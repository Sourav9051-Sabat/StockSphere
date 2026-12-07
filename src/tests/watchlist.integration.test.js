
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

const app = require("../app");
const Watchlist = require("../models/Watchlist");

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

  const loginResponse = await request(app)
    .post("/api/auth/login")
    .send({
      email,
      password: "Password123!",
    })
    .expect(200);

  return loginResponse.body.token;
};

describe("Watchlist MongoDB Integration Tests", () => {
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
      "Watchlist Test User",
      "watchlist-test@example.com"
    );

    secondUserToken = await registerAndLogin(
      "Second Watchlist User",
      "watchlist-second@example.com"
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

  test("should add a stock to the watchlist", async () => {
    const response = await request(app)
      .post("/api/watchlist")
      .set("Authorization", `Bearer ${token}`)
      .send({ symbol: "TCS" })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.stock.symbol).toBe("TCS");

    const stock = await Watchlist.findOne({ symbol: "TCS" });

    expect(stock).not.toBeNull();
    expect(stock.user).toBeDefined();
  });

  test("should convert stock symbols to uppercase", async () => {
    const response = await request(app)
      .post("/api/watchlist")
      .set("Authorization", `Bearer ${token}`)
      .send({ symbol: "infy" })
      .expect(201);

    expect(response.body.stock.symbol).toBe("INFY");
  });

  test("should reject duplicate stocks in the watchlist", async () => {
    await request(app)
      .post("/api/watchlist")
      .set("Authorization", `Bearer ${token}`)
      .send({ symbol: "RELIANCE" })
      .expect(201);

    const response = await request(app)
      .post("/api/watchlist")
      .set("Authorization", `Bearer ${token}`)
      .send({ symbol: "RELIANCE" })
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Stock already exists in watchlist"
    );
  });

  test("should retrieve the user's watchlist", async () => {
    const response = await request(app)
      .get("/api/watchlist")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(3);

    const symbols = response.body.stocks.map((stock) => stock.symbol);

    expect(symbols).toEqual(
      expect.arrayContaining(["TCS", "INFY", "RELIANCE"])
    );
  });

  test("should remove a stock from the watchlist", async () => {
    const stock = await Watchlist.findOne({
      user: (await Watchlist.findOne({ symbol: "TCS" })).user,
      symbol: "TCS",
    });

    await request(app)
      .delete(`/api/watchlist/${stock._id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    const deletedStock = await Watchlist.findById(stock._id);

    expect(deletedStock).toBeNull();
  });

  test("should return 404 when removing a stock that does not exist", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .delete(`/api/watchlist/${fakeId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    expect(response.body.success).toBe(false);
  });

  test("should reject an invalid MongoDB ObjectId", async () => {
    await request(app)
      .delete("/api/watchlist/invalid-id")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);
  });

  test("should not show another user's watchlist stocks", async () => {
    await request(app)
      .post("/api/watchlist")
      .set("Authorization", `Bearer ${secondUserToken}`)
      .send({ symbol: "WIPRO" })
      .expect(201);

    const response = await request(app)
      .get("/api/watchlist")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    const symbols = response.body.stocks.map((stock) => stock.symbol);

    expect(symbols).not.toContain("WIPRO");
  });

  test("should prevent one user from deleting another user's stock", async () => {
    const secondUserStock = await Watchlist.findOne({ symbol: "WIPRO" });

    await request(app)
      .delete(`/api/watchlist/${secondUserStock._id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    const stockStillExists = await Watchlist.findById(secondUserStock._id);

    expect(stockStillExists).not.toBeNull();
  });

  test("should reject requests without authentication", async () => {
    await request(app)
      .get("/api/watchlist")
      .expect(401);
  });
});
