
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

const app = require("../app");

const User = require("../models/User");
const Holding = require("../models/Holding");

jest.setTimeout(30000);

const TEST_DB_NAME = "stocksphere_test";

const TEST_MONGO_URI =
  "mongodb://127.0.0.1:27017/stocksphere_test?replicaSet=rs0";

describe("Portfolio MongoDB Integration Tests", () => {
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
      name: "Portfolio Integration User",
      email: "portfolio.integration@example.com",
      password: "TestPassword123",
    });

    registeredUserId = user._id;

    await Holding.create([
      {
        user: registeredUserId,
        symbol: "TCS",
        quantity: 10,
        averagePrice: 100,
      },
      {
        user: registeredUserId,
        symbol: "INFY",
        quantity: 5,
        averagePrice: 200,
      },
      {
        user: registeredUserId,
        symbol: "RELIANCE",
        quantity: 2,
        averagePrice: 500,
      },
    ]);

    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        email: "portfolio.integration@example.com",
        password: "TestPassword123",
      });

    if (loginResponse.statusCode !== 200) {
      throw new Error("Failed to authenticate portfolio test user.");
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

  test("should get portfolio using authenticated user", async () => {
    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.holdings).toBeDefined();
  });

  test("should return all three holdings", async () => {
    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(3);
    expect(response.body.holdings).toHaveLength(3);
  });

  test("should calculate individual invested values correctly", async () => {
    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    const holdings = response.body.holdings;

    const infy = holdings.find((holding) => holding.symbol === "INFY");
    const reliance = holdings.find((holding) => holding.symbol === "RELIANCE");
    const tcs = holdings.find((holding) => holding.symbol === "TCS");

    expect(infy.investedValue).toBe(1000);
    expect(reliance.investedValue).toBe(1000);
    expect(tcs.investedValue).toBe(1000);
  });

  test("should calculate total invested value correctly", async () => {
    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.body.totalInvestedValue).toBe(3000);
  });

  test("should return portfolio currency as INR", async () => {
    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.body.currency).toBe("INR");
  });

  test("should sort portfolio holdings alphabetically", async () => {
    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    const symbols = response.body.holdings.map(
      (holding) => holding.symbol,
    );

    expect(symbols).toEqual(["INFY", "RELIANCE", "TCS"]);
  });

  test("should reject portfolio access without JWT", async () => {
    const response = await request(app).get("/api/portfolio");

    expect(response.statusCode).toBe(401);
  });

  test("should return only holdings belonging to the authenticated user", async () => {
    const anotherUser = await User.create({
      name: "Another Portfolio User",
      email: "another.portfolio@example.com",
      password: "TestPassword123",
    });

    await Holding.create({
      user: anotherUser._id,
      symbol: "WIPRO",
      quantity: 20,
      averagePrice: 50,
    });

    const response = await request(app)
      .get("/api/portfolio")
      .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(3);

    expect(
      response.body.holdings.some(
        (holding) => holding.symbol === "WIPRO",
      ),
    ).toBe(false);
  });

  test("should store portfolio holdings in MongoDB for the correct user", async () => {
    const holdings = await Holding.find({
      user: registeredUserId,
    });

    expect(holdings).toHaveLength(3);

    const totalInvestedValue = holdings.reduce(
      (total, holding) =>
        total + holding.quantity * holding.averagePrice,
      0,
    );

    expect(totalInvestedValue).toBe(3000);
  });
});
