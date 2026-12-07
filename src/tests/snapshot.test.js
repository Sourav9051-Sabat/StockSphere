
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Snapshot", () => ({
  create: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
}));

jest.mock("../models/Wallet", () => ({
  findOne: jest.fn(),
}));

jest.mock("../models/Holding", () => ({
  find: jest.fn(),
}));

const app = require("../app");
const Snapshot = require("../models/Snapshot");
const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");

describe("Snapshot API Tests", () => {
  const userId = "507f1f77bcf86cd799439011";

  const mockSnapshot = {
    _id: "507f1f77bcf86cd799439012",
    user: userId,
    totalValue: 110000,
    cashBalance: 100000,
    investedValue: 10000,
    profitLoss: 0,
  };

  let sortMock;
  let skipMock;
  let limitMock;

  beforeEach(() => {
    jest.clearAllMocks();

    Wallet.findOne.mockResolvedValue({
      balance: 100000,
    });

    Holding.find.mockResolvedValue([
      {
        quantity: 2,
        averagePrice: 5000,
      },
    ]);

    Snapshot.create.mockResolvedValue(mockSnapshot);

    sortMock = jest.fn().mockReturnThis();
    skipMock = jest.fn().mockReturnThis();
    limitMock = jest.fn().mockResolvedValue([mockSnapshot]);

    Snapshot.find.mockReturnValue({
      sort: sortMock,
      skip: skipMock,
      limit: limitMock,
    });

    Snapshot.countDocuments.mockResolvedValue(1);
  });

  test("should create portfolio snapshot successfully", async () => {
    const response = await request(app).post("/api/snapshots");

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.snapshot.totalValue).toBe(110000);
  });

  test("should calculate invested value correctly", async () => {
    await request(app).post("/api/snapshots");

    expect(Snapshot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        investedValue: 10000,
        cashBalance: 100000,
        totalValue: 110000,
      }),
    );
  });

  test("should filter snapshot by logged-in user", async () => {
    await request(app).get("/api/snapshots");

    expect(Snapshot.find).toHaveBeenCalledWith({
      user: userId,
    });
  });

  test("should fetch snapshots successfully", async () => {
    const response = await request(app).get("/api/snapshots");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.snapshots).toHaveLength(1);
  });

  test("should sort snapshots by newest first", async () => {
    await request(app).get("/api/snapshots");

    expect(sortMock).toHaveBeenCalledWith({
      recordedAt: -1,
    });
  });

  test("should support pagination", async () => {
    await request(app).get("/api/snapshots?page=2&limit=5");

    expect(skipMock).toHaveBeenCalledWith(5);
    expect(limitMock).toHaveBeenCalledWith(5);
  });

  test("should return 404 when wallet is not found", async () => {
    Wallet.findOne.mockResolvedValue(null);

    const response = await request(app).post("/api/snapshots");

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(Snapshot.create).not.toHaveBeenCalled();
  });
});
