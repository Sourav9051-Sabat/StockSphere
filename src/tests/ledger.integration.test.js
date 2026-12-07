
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

let databaseConnected = false;
let token;
let secondUserToken;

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

describe("Ledger MongoDB Integration Tests", () => {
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
      "Ledger Test User",
      "ledger-test@example.com"
    );

    secondUserToken = await registerAndLogin(
      "Second Ledger User",
      "ledger-second@example.com"
    );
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

  test("should retrieve the user's ledger", async () => {
    const response = await request(app)
      .get("/api/ledger")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.totalTransactions).toBe(1);
    expect(response.body.currentPage).toBe(1);
    expect(response.body.totalPages).toBe(1);
  });

  test("should contain the initial wallet transaction", async () => {
    const response = await request(app)
      .get("/api/ledger")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    const transaction = response.body.transactions[0];

    expect(transaction.transactionType).toBe("INITIAL");
    expect(transaction.amount).toBe(100000);
    expect(transaction.balanceBefore).toBe(0);
    expect(transaction.balanceAfter).toBe(100000);
    expect(transaction.description).toBeDefined();
  });

  test("should store the initial ledger transaction in MongoDB", async () => {
    const user = await User.findOne({
      email: "ledger-test@example.com",
    });

    const wallet = await Wallet.findOne({ user: user._id });

    const transaction = await Ledger.findOne({
      user: user._id,
      transactionType: "INITIAL",
    });

    expect(transaction).not.toBeNull();
    expect(transaction.wallet.toString()).toBe(wallet._id.toString());
    expect(transaction.amount).toBe(100000);
  });

  test("should return correct pagination metadata", async () => {
    const response = await request(app)
      .get("/api/ledger?page=1&limit=5")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.currentPage).toBe(1);
    expect(response.body.count).toBe(1);
    expect(response.body.totalTransactions).toBe(1);
    expect(response.body.totalPages).toBe(1);
  });

  test("should return an empty result for a page beyond available transactions", async () => {
    const response = await request(app)
      .get("/api/ledger?page=5&limit=5")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(0);
    expect(response.body.totalTransactions).toBe(1);
    expect(response.body.currentPage).toBe(5);
    expect(response.body.totalPages).toBe(1);
  });

  test("should enforce the maximum pagination limit of 100", async () => {
    const response = await request(app)
      .get("/api/ledger?page=1&limit=500")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.count).toBe(1);
    expect(response.body.totalTransactions).toBe(1);
    expect(response.body.totalPages).toBe(1);
  });

  test("should use default pagination values for invalid query values", async () => {
    const response = await request(app)
      .get("/api/ledger?page=invalid&limit=invalid")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.currentPage).toBe(1);
    expect(response.body.count).toBe(1);
    expect(response.body.totalPages).toBe(1);
  });

  test("should not show another user's ledger transactions", async () => {
    const response = await request(app)
      .get("/api/ledger")
      .set("Authorization", `Bearer ${secondUserToken}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.totalTransactions).toBe(1);

    const transaction = response.body.transactions[0];

    expect(transaction.transactionType).toBe("INITIAL");
    expect(transaction.amount).toBe(100000);
  });

  test("should reject requests without authentication", async () => {
    await request(app)
      .get("/api/ledger")
      .expect(401);
  });
});
