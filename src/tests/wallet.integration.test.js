
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

const app = require("../app");

const User = require("../models/User");
const Wallet = require("../models/Wallet");
const Ledger = require("../models/Ledger");

jest.setTimeout(30000);

const TEST_DB_NAME = "stocksphere_test";

const TEST_MONGO_URI =
  "mongodb://127.0.0.1:27017/stocksphere_test?replicaSet=rs0";

describe("Wallet MongoDB Integration Tests", () => {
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
      name: "Wallet Integration User",
      email: "wallet.integration@example.com",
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

    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        email: "wallet.integration@example.com",
        password: "TestPassword123",
      });

    if (loginResponse.statusCode !== 200) {
      throw new Error("Failed to authenticate wallet test user.");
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
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  }, 30000);

  test("should get wallet using authenticated user", async () => {
    const response = await request(app)
      .get("/api/wallet")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.wallet).toBeDefined();
  });

  test("should return wallet balance of 100000 INR", async () => {
    const response = await request(app)
      .get("/api/wallet")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.wallet.balance).toBe(100000);
  });

  test("should return wallet currency as INR", async () => {
    const response = await request(app)
      .get("/api/wallet")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.wallet.currency).toBe("INR");
  });

  test("should reject wallet access without JWT", async () => {
    const response = await request(app).get("/api/wallet");

    expect(response.statusCode).toBe(401);
  });

  test("should store wallet in MongoDB for the correct user", async () => {
    const wallet = await Wallet.findOne({
      user: registeredUserId,
    });

    expect(wallet).not.toBeNull();
    expect(wallet.balance).toBe(100000);
    expect(wallet.currency).toBe("INR");
  });
});
