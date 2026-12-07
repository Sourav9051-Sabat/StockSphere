
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

const app = require("../app");
const Alert = require("../models/Alert");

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

describe("Alerts MongoDB Integration Tests", () => {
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
      "Alert Test User",
      "alert-test@example.com"
    );

    secondUserToken = await registerAndLogin(
      "Second Alert User",
      "alert-second@example.com"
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

  test("should create a price alert", async () => {
    const response = await request(app)
      .post("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        symbol: "TCS",
        targetPrice: 4000,
        condition: "ABOVE",
      })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.alert.symbol).toBe("TCS");
    expect(response.body.alert.targetPrice).toBe(4000);
    expect(response.body.alert.condition).toBe("ABOVE");
  });

  test("should convert stock symbols to uppercase", async () => {
    const response = await request(app)
      .post("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        symbol: "infy",
        targetPrice: 2000,
        condition: "BELOW",
      })
      .expect(201);

    expect(response.body.alert.symbol).toBe("INFY");
  });

  test("should set default alert status fields", async () => {
    const response = await request(app)
      .post("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        symbol: "RELIANCE",
        targetPrice: 1500,
        condition: "ABOVE",
      })
      .expect(201);

    expect(response.body.alert.isActive).toBe(true);
    expect(response.body.alert.isTriggered).toBe(false);
    expect(response.body.alert.triggeredAt).toBeNull();
  });

  test("should reject an invalid alert condition", async () => {
    await request(app)
      .post("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        symbol: "TCS",
        targetPrice: 4000,
        condition: "EQUAL",
      })
      .expect(400);
  });

  test("should reject a non-positive target price", async () => {
    await request(app)
      .post("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        symbol: "TCS",
        targetPrice: 0,
        condition: "ABOVE",
      })
      .expect(400);
  });

  test("should retrieve the user's alerts", async () => {
    const response = await request(app)
      .get("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(3);

    const symbols = response.body.alerts.map((alert) => alert.symbol);

    expect(symbols).toEqual(
      expect.arrayContaining(["TCS", "INFY", "RELIANCE"])
    );
  });

  test("should deactivate an alert", async () => {
    const alert = await Alert.findOne({
      symbol: "TCS",
      condition: "ABOVE",
    });

    const response = await request(app)
      .put(`/api/alerts/${alert._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ isActive: false })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.alert.isActive).toBe(false);

    const updatedAlert = await Alert.findById(alert._id);

    expect(updatedAlert.isActive).toBe(false);
  });

  test("should activate an alert", async () => {
    const alert = await Alert.findOne({
      symbol: "TCS",
      condition: "ABOVE",
    });

    const response = await request(app)
      .put(`/api/alerts/${alert._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ isActive: true })
      .expect(200);

    expect(response.body.alert.isActive).toBe(true);
  });

  test("should reject an invalid alert status", async () => {
    const alert = await Alert.findOne({ symbol: "TCS" });

    await request(app)
      .put(`/api/alerts/${alert._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ isActive: "yes" })
      .expect(400);
  });

  test("should reject an invalid MongoDB ObjectId", async () => {
    await request(app)
      .put("/api/alerts/invalid-id")
      .set("Authorization", `Bearer ${token}`)
      .send({ isActive: false })
      .expect(400);
  });

  test("should return 404 when updating a missing alert", async () => {
    const fakeId = new mongoose.Types.ObjectId();

    await request(app)
      .put(`/api/alerts/${fakeId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ isActive: false })
      .expect(404);
  });

  test("should delete an alert", async () => {
    const alert = await Alert.findOne({ symbol: "RELIANCE" });

    const response = await request(app)
      .delete(`/api/alerts/${alert._id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);

    const deletedAlert = await Alert.findById(alert._id);

    expect(deletedAlert).toBeNull();
  });

  test("should not show another user's alerts", async () => {
    await request(app)
      .post("/api/alerts")
      .set("Authorization", `Bearer ${secondUserToken}`)
      .send({
        symbol: "WIPRO",
        targetPrice: 500,
        condition: "ABOVE",
      })
      .expect(201);

    const response = await request(app)
      .get("/api/alerts")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    const symbols = response.body.alerts.map((alert) => alert.symbol);

    expect(symbols).not.toContain("WIPRO");
  });

  test("should prevent one user from deleting another user's alert", async () => {
    const secondUserAlert = await Alert.findOne({ symbol: "WIPRO" });

    await request(app)
      .delete(`/api/alerts/${secondUserAlert._id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    const alertStillExists = await Alert.findById(secondUserAlert._id);

    expect(alertStillExists).not.toBeNull();
  });

  test("should reject requests without authentication", async () => {
    await request(app)
      .get("/api/alerts")
      .expect(401);
  });
});
