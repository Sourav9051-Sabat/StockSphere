
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Wallet", () => ({
  findOne: jest.fn(),
}));

jest.mock("../models/Holding", () => ({
  find: jest.fn(),
}));

jest.mock("../models/Order", () => ({
  countDocuments: jest.fn(),
}));

jest.mock("../models/Watchlist", () => ({
  countDocuments: jest.fn(),
}));

jest.mock("../models/Alert", () => ({
  countDocuments: jest.fn(),
}));

const app = require("../app");

const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");
const Order = require("../models/Order");
const Watchlist = require("../models/Watchlist");
const Alert = require("../models/Alert");

describe("Dashboard API Tests", () => {
  const userId = "507f1f77bcf86cd799439011";

  beforeEach(() => {
    jest.clearAllMocks();

    Wallet.findOne.mockResolvedValue({
      balance: 95000,
    });

    Holding.find.mockResolvedValue([
      {
        symbol: "TCS",
        quantity: 10,
        averagePrice: 3500,
      },
      {
        symbol: "INFY",
        quantity: 5,
        averagePrice: 1500,
      },
    ]);

    Order.countDocuments.mockResolvedValue(10);
    Watchlist.countDocuments.mockResolvedValue(4);
    Alert.countDocuments.mockResolvedValue(2);
  });

  test("should fetch dashboard successfully", async () => {
    const response = await request(app).get("/api/dashboard");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.dashboard.walletBalance).toBe(95000);
    expect(response.body.dashboard.totalOrders).toBe(10);
    expect(response.body.dashboard.watchlistCount).toBe(4);
    expect(response.body.dashboard.activeAlerts).toBe(2);
    expect(response.body.dashboard.currency).toBe("INR");
  });

  test("should filter all dashboard data by logged-in user", async () => {
    await request(app).get("/api/dashboard");

    expect(Wallet.findOne).toHaveBeenCalledWith({
      user: userId,
    });

    expect(Holding.find).toHaveBeenCalledWith({
      user: userId,
    });

    expect(Order.countDocuments).toHaveBeenCalledWith({
      user: userId,
    });

    expect(Watchlist.countDocuments).toHaveBeenCalledWith({
      user: userId,
    });

    expect(Alert.countDocuments).toHaveBeenCalledWith({
      user: userId,
      isActive: true,
      isTriggered: false,
    });
  });

  test("should calculate total invested value correctly", async () => {
    const response = await request(app).get("/api/dashboard");

    // TCS: 10 * 3500 = 35000
    // INFY: 5 * 1500 = 7500

    expect(response.body.dashboard.totalInvestedValue).toBe(42500);
  });

  test("should calculate total holdings correctly", async () => {
    const response = await request(app).get("/api/dashboard");

    expect(response.body.dashboard.totalHoldings).toBe(2);
  });

  test("should return empty dashboard when user has no data", async () => {
    Wallet.findOne.mockResolvedValue(null);
    Holding.find.mockResolvedValue([]);
    Order.countDocuments.mockResolvedValue(0);
    Watchlist.countDocuments.mockResolvedValue(0);
    Alert.countDocuments.mockResolvedValue(0);

    const response = await request(app).get("/api/dashboard");

    expect(response.statusCode).toBe(200);
    expect(response.body.dashboard.walletBalance).toBe(0);
    expect(response.body.dashboard.totalInvestedValue).toBe(0);
    expect(response.body.dashboard.totalHoldings).toBe(0);
    expect(response.body.dashboard.totalOrders).toBe(0);
    expect(response.body.dashboard.watchlistCount).toBe(0);
    expect(response.body.dashboard.activeAlerts).toBe(0);
  });

  test("should return zero wallet balance when wallet is missing", async () => {
    Wallet.findOne.mockResolvedValue(null);

    const response = await request(app).get("/api/dashboard");

    expect(response.statusCode).toBe(200);
    expect(response.body.dashboard.walletBalance).toBe(0);
  });

  test("should round total invested value to two decimal places", async () => {
    Holding.find.mockResolvedValue([
      {
        symbol: "TCS",
        quantity: 3,
        averagePrice: 100.123,
      },
    ]);

    const response = await request(app).get("/api/dashboard");

    expect(response.body.dashboard.totalInvestedValue).toBe(300.37);
  });
});
