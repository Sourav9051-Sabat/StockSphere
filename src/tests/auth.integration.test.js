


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

describe("Authentication MongoDB Integration Tests", () => {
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

  test("should register a new user in MongoDB", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Integration User",
        email: "integration@example.com",
        password: "TestPassword123",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();

    authToken = response.body.token;
    registeredUserId = response.body.user.id;

    const user = await User.findById(registeredUserId);

    expect(user).not.toBeNull();
    expect(user.email).toBe("integration@example.com");
    expect(user.password).not.toBe("TestPassword123");
    expect(user.role).toBe("USER");
  });

  test("should create a wallet with 100000 INR balance", async () => {
    const wallet = await Wallet.findOne({
      user: registeredUserId,
    });

    expect(wallet).not.toBeNull();
    expect(wallet.balance).toBe(100000);
    expect(wallet.currency).toBe("INR");
  });

  test("should create an initial ledger transaction", async () => {
    const transaction = await Ledger.findOne({
      user: registeredUserId,
    });

    expect(transaction).not.toBeNull();
    expect(transaction.transactionType).toBe("INITIAL");
    expect(transaction.amount).toBe(100000);
    expect(transaction.balanceBefore).toBe(0);
    expect(transaction.balanceAfter).toBe(100000);
  });

  test("should reject duplicate registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Integration User",
        email: "integration@example.com",
        password: "TestPassword123",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);

    expect(await User.countDocuments()).toBe(1);
  });

  test("should login using real MongoDB user", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "integration@example.com",
        password: "TestPassword123",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
  });

  test("should access protected profile using JWT", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe("integration@example.com");
  });

  test("should reject protected profile without JWT", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.statusCode).toBe(401);
  });
});
