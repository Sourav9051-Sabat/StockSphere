
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Watchlist", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
  findOneAndDelete: jest.fn(),
}));

const app = require("../app");
const Watchlist = require("../models/Watchlist");

describe("Watchlist API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should add stock to watchlist successfully", async () => {
    Watchlist.findOne.mockResolvedValue(null);

    Watchlist.create.mockResolvedValue({
      symbol: "TCS",
    });

    const response = await request(app)
      .post("/api/watchlist")
      .send({
        symbol: "TCS",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.stock.symbol).toBe("TCS");

    expect(Watchlist.create).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
      symbol: "TCS",
    });
  });

  test("should reject duplicate stock", async () => {
    Watchlist.findOne.mockResolvedValue({
      symbol: "TCS",
    });

    const response = await request(app)
      .post("/api/watchlist")
      .send({
        symbol: "TCS",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Stock already exists in watchlist"
    );

    expect(Watchlist.create).not.toHaveBeenCalled();
  });

  test("should reject invalid watchlist input", async () => {
    const response = await request(app)
      .post("/api/watchlist")
      .send({});

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Watchlist.create).not.toHaveBeenCalled();
  });

  test("should fetch watchlist successfully", async () => {
    const mockStocks = [
      { symbol: "TCS" },
      { symbol: "INFY" },
    ];

    const query = {
      sort: jest.fn().mockResolvedValue(mockStocks),
    };

    Watchlist.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/watchlist");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.stocks).toHaveLength(2);

    expect(Watchlist.find).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
    });

    expect(query.sort).toHaveBeenCalledWith({
      createdAt: -1,
    });
  });

  test("should return empty watchlist", async () => {
    const query = {
      sort: jest.fn().mockResolvedValue([]),
    };

    Watchlist.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/watchlist");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.stocks).toEqual([]);
  });

  test("should remove stock successfully", async () => {
    Watchlist.findOneAndDelete.mockResolvedValue({
      _id: "507f1f77bcf86cd799439012",
      symbol: "TCS",
    });

    const response = await request(app)
      .delete("/api/watchlist/507f1f77bcf86cd799439012");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);

    expect(Watchlist.findOneAndDelete).toHaveBeenCalledWith({
      _id: "507f1f77bcf86cd799439012",
      user: "507f1f77bcf86cd799439011",
    });
  });

  test("should return 404 when stock is not found", async () => {
    Watchlist.findOneAndDelete.mockResolvedValue(null);

    const response = await request(app)
      .delete("/api/watchlist/507f1f77bcf86cd799439012");

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe(
      "Stock not found in watchlist"
    );
  });

  test("should reject invalid stock ID", async () => {
    const response = await request(app)
      .delete("/api/watchlist/invalid-id");

    expect(response.statusCode).toBe(400);
    expect(Watchlist.findOneAndDelete).not.toHaveBeenCalled();
  });
});
