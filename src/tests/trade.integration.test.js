
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

const stockApiService = require("../services/stockApiService");

const stockPriceSpy = jest
  .spyOn(stockApiService, "getStockPrice")
  .mockResolvedValue({ price: 100 });

const app = require("../app");

const User = require("../models/User");
const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");
const Order = require("../models/Order");
const Ledger = require("../models/Ledger");

jest.setTimeout(30000);

const TEST_DB_NAME = "stocksphere_test";

const TEST_MONGO_URI =
  "mongodb://127.0.0.1:27017/stocksphere_test?replicaSet=rs0";

describe("Trading MongoDB Integration Tests", () => {
  let authToken;
  let registeredUserId;
  let databaseConnected = false;

  beforeAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      throw new Error("Mongoose is already connected.");
    }

    const databaseName = new URL(TEST_MONGO_URI).pathname.slice(1);

    if (databaseName !== TEST_DB_NAME) {
      throw new Error("Unsafe database configuration.");
    }

    await mongoose.connect(TEST_MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      runtimeAdapters: {
        os: os,
      },
    });

    databaseConnected = true;

    if (mongoose.connection.name !== TEST_DB_NAME) {
      throw new Error("Connected to an unexpected database.");
    }

    await mongoose.connection.dropDatabase();

    const user = await User.create({
      name: "Trade Integration User",
      email: "trade.integration@example.com",
      password: "TestPassword123",
    });

    registeredUserId = user._id;

    const wallet = await Wallet.create({
      user: user._id,
    });

    await Ledger.create({
      user: user._id,
      wallet: wallet._id,
      transactionType: "INITIAL",
      amount: wallet.balance,
      balanceBefore: 0,
      balanceAfter: wallet.balance,
      description: "Initial virtual wallet funding",
    });

    const loginResponse = await request(app).post("/api/auth/login").send({
      email: "trade.integration@example.com",
      password: "TestPassword123",
    });

    if (loginResponse.statusCode !== 200) {
      throw new Error("Failed to authenticate trade test user.");
    }

    authToken = loginResponse.body.token;
  }, 30000);

  afterAll(async () => {
    try {
      if (
        databaseConnected &&
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === TEST_DB_NAME
      ) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      stockPriceSpy.mockRestore();

      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  }, 30000);

  // BUY order test
  test("should execute BUY order and deduct wallet balance", async () => {
    stockPriceSpy.mockResolvedValue({ price: 100 });

    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        symbol: "TCS",
        orderType: "BUY",
        quantity: 10,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.order.orderType).toBe("BUY");
    expect(response.body.order.symbol).toBe("TCS");
    expect(response.body.order.quantity).toBe(10);
    expect(response.body.order.price).toBe(100);
    expect(response.body.order.totalAmount).toBe(1000);
    expect(response.body.order.status).toBe("EXECUTED");

    expect(response.body.wallet.balance).toBe(99000);
  });

  // Holding creation test
  test("should create holding after BUY order", async () => {
    const holding = await Holding.findOne({
      user: registeredUserId,
      symbol: "TCS",
    });

    expect(holding).not.toBeNull();
    expect(holding.quantity).toBe(10);
    expect(holding.averagePrice).toBe(100);
  });

  // SELL order test
  test("should execute SELL order and credit wallet balance", async () => {
    stockPriceSpy.mockResolvedValue({ price: 120 });

    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        symbol: "TCS",
        orderType: "SELL",
        quantity: 4,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.order.orderType).toBe("SELL");
    expect(response.body.order.symbol).toBe("TCS");
    expect(response.body.order.quantity).toBe(4);
    expect(response.body.order.price).toBe(120);
    expect(response.body.order.totalAmount).toBe(480);
    expect(response.body.order.realizedProfitLoss).toBe(80);

    expect(response.body.wallet.balance).toBe(99480);
  });

  // Holding quantity update test
  test("should update holding quantity after SELL order", async () => {
    const holding = await Holding.findOne({
      user: registeredUserId,
      symbol: "TCS",
    });

    expect(holding).not.toBeNull();
    expect(holding.quantity).toBe(6);
    expect(holding.averagePrice).toBe(100);
  });

  // Order history test
  test("should create BUY and SELL orders in MongoDB", async () => {
    const orders = await Order.find({
      user: registeredUserId,
    }).sort({ createdAt: 1 });

    expect(orders).toHaveLength(2);
    expect(orders[0].orderType).toBe("BUY");
    expect(orders[1].orderType).toBe("SELL");
  });

  // Ledger verification test
  test("should record BUY and SELL transactions in ledger", async () => {
    const transactions = await Ledger.find({
      user: registeredUserId,
    }).sort({ createdAt: 1 });

    expect(transactions).toHaveLength(3);

    expect(transactions[0].transactionType).toBe("INITIAL");

    expect(transactions[1].transactionType).toBe("BUY");
    expect(transactions[1].amount).toBe(1000);
    expect(transactions[1].balanceBefore).toBe(100000);
    expect(transactions[1].balanceAfter).toBe(99000);

    expect(transactions[2].transactionType).toBe("SELL");
    expect(transactions[2].amount).toBe(480);
    expect(transactions[2].balanceBefore).toBe(99000);
    expect(transactions[2].balanceAfter).toBe(99480);
  });

  // Insufficient wallet balance test
  test("should reject BUY when wallet balance is insufficient", async () => {
    stockPriceSpy.mockResolvedValue({ price: 100 });

    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        symbol: "RELIANCE",
        orderType: "BUY",
        quantity: 10000,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Insufficient wallet balance");

    expect(
      await Order.countDocuments({
        user: registeredUserId,
      }),
    ).toBe(2);
  });

  // Insufficient stock quantity test
  test("should reject SELL when stock quantity is insufficient", async () => {
    stockPriceSpy.mockResolvedValue({ price: 120 });

    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        symbol: "TCS",
        orderType: "SELL",
        quantity: 100,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Insufficient stock quantity");

    expect(
      await Order.countDocuments({
        user: registeredUserId,
      }),
    ).toBe(2);
  });

  // Authentication test
  test("should reject trading without JWT", async () => {
    const response = await request(app).post("/api/orders").send({
      symbol: "TCS",
      orderType: "BUY",
      quantity: 1,
    });

    expect(response.statusCode).toBe(401);
  });

  // MongoDB transaction rollback test
  test("should rollback entire trade when ledger creation fails", async () => {
    stockPriceSpy.mockResolvedValue({ price: 100 });

    const ledgerCreateSpy = jest
      .spyOn(Ledger, "create")
      .mockRejectedValueOnce(new Error("Simulated ledger failure"));

    let response;

    try {
      response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          symbol: "RELIANCE",
          orderType: "BUY",
          quantity: 1,
        });
    } finally {
      ledgerCreateSpy.mockRestore();
    }

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Internal Server Error");

    const wallet = await Wallet.findOne({
      user: registeredUserId,
    });

    const holding = await Holding.findOne({
      user: registeredUserId,
      symbol: "RELIANCE",
    });

    const orders = await Order.find({
      user: registeredUserId,
    });

    const transactions = await Ledger.find({
      user: registeredUserId,
    });

    expect(wallet.balance).toBe(99480);
    expect(holding).toBeNull();
    expect(orders).toHaveLength(2);
    expect(transactions).toHaveLength(3);
  });

  // Concurrent BUY safety test
  test("should prevent overspending when two BUY orders run simultaneously", async () => {
    stockPriceSpy.mockResolvedValue({ price: 100 });

    const createBuyOrder = () =>
      request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          symbol: "RELIANCE",
          orderType: "BUY",
          quantity: 600,
        });

    const responses = await Promise.all([createBuyOrder(), createBuyOrder()]);

    const successfulOrders = responses.filter(
      (response) => response.statusCode === 201,
    );

    const rejectedOrders = responses.filter(
      (response) => response.statusCode === 400,
    );

    expect(successfulOrders).toHaveLength(1);
    expect(rejectedOrders).toHaveLength(1);

    expect(rejectedOrders[0].body.message).toBe("Insufficient wallet balance");

    const wallet = await Wallet.findOne({
      user: registeredUserId,
    });

    const holding = await Holding.findOne({
      user: registeredUserId,
      symbol: "RELIANCE",
    });

    expect(wallet.balance).toBe(39480);
    expect(holding).not.toBeNull();
    expect(holding.quantity).toBe(600);

    expect(
      await Order.countDocuments({
        user: registeredUserId,
      }),
    ).toBe(3);

    expect(
      await Ledger.countDocuments({
        user: registeredUserId,
      }),
    ).toBe(4);
  });

  // Concurrent SELL safety test
  test("should prevent selling the same shares twice when SELL orders run simultaneously", async () => {
    stockPriceSpy.mockResolvedValue({ price: 120 });

    const createSellOrder = () =>
      request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          symbol: "TCS",
          orderType: "SELL",
          quantity: 4,
        });

    const responses = await Promise.all([createSellOrder(), createSellOrder()]);

    const successfulOrders = responses.filter(
      (response) => response.statusCode === 201,
    );

    const rejectedOrders = responses.filter(
      (response) => response.statusCode === 400,
    );

    expect(successfulOrders).toHaveLength(1);
    expect(rejectedOrders).toHaveLength(1);

    expect(rejectedOrders[0].body.message).toBe("Insufficient stock quantity");

    const wallet = await Wallet.findOne({
      user: registeredUserId,
    });

    const holding = await Holding.findOne({
      user: registeredUserId,
      symbol: "TCS",
    });

    expect(wallet.balance).toBe(39960);
    expect(holding).not.toBeNull();
    expect(holding.quantity).toBe(2);

    expect(
      await Order.countDocuments({
        user: registeredUserId,
      }),
    ).toBe(4);

    expect(
      await Ledger.countDocuments({
        user: registeredUserId,
      }),
    ).toBe(5);
  });
});
