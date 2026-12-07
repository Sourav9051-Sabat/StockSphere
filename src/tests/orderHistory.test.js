
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Order", () => ({
  find: jest.fn(),
  countDocuments: jest.fn(),
}));

const app = require("../app");
const Order = require("../models/Order");

describe("Order History API Tests", () => {
  const mockOrders = [
    {
      symbol: "TCS",
      orderType: "BUY",
      quantity: 2,
      price: 4000,
    },
    {
      symbol: "INFY",
      orderType: "SELL",
      quantity: 1,
      price: 1800,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    const query = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue(mockOrders),
    };

    Order.find.mockReturnValue(query);
    Order.countDocuments.mockResolvedValue(2);
  });

  test("should fetch order history successfully", async () => {
    const response = await request(app)
      .get("/api/order-history");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.totalOrders).toBe(2);
    expect(response.body.orders).toHaveLength(2);
  });

  test("should filter orders by logged-in user", async () => {
    await request(app).get("/api/order-history");

    expect(Order.find).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
    });

    expect(Order.countDocuments).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
    });
  });

  test("should sort orders by newest first", async () => {
    await request(app).get("/api/order-history");

    const query = Order.find.mock.results[0].value;

    expect(query.sort).toHaveBeenCalledWith({
      createdAt: -1,
    });
  });

  test("should support pagination", async () => {
    await request(app).get("/api/order-history?page=2&limit=5");

    const query = Order.find.mock.results[0].value;

    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  test("should limit maximum page size to 100", async () => {
    await request(app).get("/api/order-history?page=1&limit=500");

    const query = Order.find.mock.results[0].value;

    expect(query.limit).toHaveBeenCalledWith(100);
  });

  test("should return empty history when user has no orders", async () => {
    const query = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
    };

    Order.find.mockReturnValue(query);
    Order.countDocuments.mockResolvedValue(0);

    const response = await request(app)
      .get("/api/order-history");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.totalOrders).toBe(0);
    expect(response.body.orders).toEqual([]);
  });
});
