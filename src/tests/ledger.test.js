
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Ledger", () => ({
  find: jest.fn(),
  countDocuments: jest.fn(),
}));

const app = require("../app");
const Ledger = require("../models/Ledger");

describe("Ledger API Tests", () => {
  const userId = "507f1f77bcf86cd799439011";

  const mockTransactions = [
    {
      _id: "507f1f77bcf86cd799439012",
      transactionType: "INITIAL",
      amount: 100000,
      balanceBefore: 0,
      balanceAfter: 100000,
    },
    {
      _id: "507f1f77bcf86cd799439013",
      transactionType: "BUY",
      amount: 5000,
      balanceBefore: 100000,
      balanceAfter: 95000,
    },
  ];

  let sortMock;
  let skipMock;
  let limitMock;

  beforeEach(() => {
    jest.clearAllMocks();

    sortMock = jest.fn().mockReturnThis();
    skipMock = jest.fn().mockReturnThis();
    limitMock = jest.fn().mockResolvedValue(mockTransactions);

    Ledger.find.mockReturnValue({
      sort: sortMock,
      skip: skipMock,
      limit: limitMock,
    });

    Ledger.countDocuments.mockResolvedValue(2);
  });

  test("should fetch ledger successfully", async () => {
    const response = await request(app).get("/api/ledger");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.transactions).toHaveLength(2);
  });

  test("should filter transactions by logged-in user", async () => {
    await request(app).get("/api/ledger");

    expect(Ledger.find).toHaveBeenCalledWith({
      user: userId,
    });
  });

  test("should sort transactions by newest first", async () => {
    await request(app).get("/api/ledger");

    expect(sortMock).toHaveBeenCalledWith({
      createdAt: -1,
    });
  });

  test("should support pagination", async () => {
    await request(app).get("/api/ledger?page=2&limit=5");

    expect(skipMock).toHaveBeenCalledWith(5);
    expect(limitMock).toHaveBeenCalledWith(5);
  });

  test("should limit maximum page size to 100", async () => {
    await request(app).get("/api/ledger?page=1&limit=500");

    expect(limitMock).toHaveBeenCalledWith(100);
  });

  test("should return empty ledger when no transactions exist", async () => {
    limitMock.mockResolvedValue([]);

    Ledger.countDocuments.mockResolvedValue(0);

    const response = await request(app).get("/api/ledger");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.totalTransactions).toBe(0);
    expect(response.body.transactions).toEqual([]);
  });
});
