
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

const app = require("../app");

const User = require("../models/User");
const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");
const Order = require("../models/Order");
const Watchlist = require("../models/Watchlist");
const Alert = require("../models/Alert");
const Ledger = require("../models/Ledger");

jest.setTimeout(30000);

const TEST_DB_NAME = "stocksphere_test";
const TEST_MONGO_URI =
  "mongodb://127.0.0.1:27017/stocksphere_test?replicaSet=rs0";

let databaseConnected = false;
let token;
let secondUserToken;
let userId;
let secondUserId;

const registerAndLogin = async (name, email) => {
  await request(app)
    .post("/api/auth/register")
    .send({
      name,
      email,
      password: "Password123!",
    })
    .expect(201);

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email,
      password: "Password123!",
    })
    .expect(200);

  return response.body.token;
};

describe("Dashboard MongoDB Integration Tests", () => {
  beforeAll(async () => {
    expect(mongoose.connection.readyState).toBe(0);

    const databaseName = new URL(TEST_MONGO_URI).pathname.slice(1);
    expect(databaseName).toBe(TEST_DB_NAME);

    await mongoose.connect(TEST_MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      runtimeAdapters: {
        os: os,
      },
    });

    databaseConnected = true;

    expect(mongoose.connection.name).toBe(TEST_DB_NAME);

    await mongoose.connection.dropDatabase();

    token = await registerAndLogin(
      "Dashboard Test User",
      "dashboard-test@example.com"
    );

    secondUserToken = await registerAndLogin(
      "Second Dashboard User",
      "dashboard-second@example.com"
    );

    const user = await User.findOne({
      email: "dashboard-test@example.com",
    });

    const secondUser = await User.findOne({
      email: "dashboard-second@example.com",
    });

    userId = user._id;
    secondUserId = secondUser._id;

    const wallet = await Wallet.findOne({ user: userId });

    // Create two holdings worth 1000 and 2000 INR.
    await Holding.create([
      {
        user: userId,
        symbol: "TCS",
        quantity: 10,
        averagePrice: 100,
      },
      {
        user: userId,
        symbol: "INFY",
        quantity: 10,
        averagePrice: 200,
      },
    ]);

    // Create two orders for the dashboard count.
    await Order.create([
      {
        user: userId,
        symbol: "TCS",
        orderType: "BUY",
        quantity: 10,
        price: 100,
        totalAmount: 1000,
        status: "EXECUTED",
      },
      {
        user: userId,
        symbol: "INFY",
        orderType: "BUY",
        quantity: 10,
        price: 200,
        totalAmount: 2000,
        status: "EXECUTED",
      },
    ]);

    await Watchlist.create([
      { user: userId, symbol: "TCS" },
      { user: userId, symbol: "INFY" },
      { user: userId, symbol: "RELIANCE" },
    ]);

    await Alert.create([
      {
        user: userId,
        symbol: "TCS",
        targetPrice: 4000,
        condition: "ABOVE",
      },
      {
        user: userId,
        symbol: "INFY",
        targetPrice: 2000,
        condition: "BELOW",
      },
      {
        user: userId,
        symbol: "RELIANCE",
        targetPrice: 1500,
        condition: "ABOVE",
        isActive: false,
      },
      {
        user: userId,
        symbol: "WIPRO",
        targetPrice: 500,
        condition: "ABOVE",
        isTriggered: true,
      },
    ]);

    // Keep references to seeded records verified in the database.
    expect(wallet).not.toBeNull();
    expect(await Ledger.countDocuments({ user: userId })).toBe(1);

    // Add unrelated records for the second user.
    await Holding.create({
      user: secondUserId,
      symbol: "WIPRO",
      quantity: 5,
      averagePrice: 100,
    });

    await Watchlist.create({
      user: secondUserId,
      symbol: "WIPRO",
    });

    await Alert.create({
      user: secondUserId,
      symbol: "WIPRO",
      targetPrice: 500,
      condition: "ABOVE",
    });
  });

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
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  }, 30000);

  test("should retrieve the authenticated user's dashboard", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.dashboard).toBeDefined();
  });

  test("should return the correct wallet balance", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.walletBalance).toBe(100000);
  });

  test("should calculate total invested value correctly", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.totalInvestedValue).toBe(3000);
  });

  test("should return the correct number of holdings", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.totalHoldings).toBe(2);
  });

  test("should return the correct number of orders", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.totalOrders).toBe(2);
  });

  test("should return the correct watchlist count", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.watchlistCount).toBe(3);
  });

  test("should count only active and untriggered alerts", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.activeAlerts).toBe(2);
  });

  test("should return INR as dashboard currency", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.currency).toBe("INR");
  });

  test("should not include another user's records", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.dashboard.totalHoldings).toBe(2);
    expect(response.body.dashboard.watchlistCount).toBe(3);
    expect(response.body.dashboard.activeAlerts).toBe(2);
  });

  test("should return an empty dashboard for a user without trading activity", async () => {
    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${secondUserToken}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.dashboard.walletBalance).toBe(100000);
    expect(response.body.dashboard.totalInvestedValue).toBe(500);
    expect(response.body.dashboard.totalHoldings).toBe(1);
    expect(response.body.dashboard.totalOrders).toBe(0);
    expect(response.body.dashboard.watchlistCount).toBe(1);
    expect(response.body.dashboard.activeAlerts).toBe(1);
  });

  test("should reject requests without authentication", async () => {
    await request(app)
      .get("/api/dashboard")
      .expect(401);
  });
});
