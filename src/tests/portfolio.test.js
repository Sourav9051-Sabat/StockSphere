
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Holding", () => ({
  find: jest.fn(),
}));

const app = require("../app");
const Holding = require("../models/Holding");

describe("Portfolio API Tests", () => {
  const mockHoldings = [
    {
      symbol: "TCS",
      quantity: 5,
      averagePrice: 4000,
    },
    {
      symbol: "INFY",
      quantity: 10,
      averagePrice: 1500,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    const query = {
      sort: jest.fn().mockResolvedValue(mockHoldings),
    };

    Holding.find.mockReturnValue(query);
  });

  test("should fetch portfolio successfully", async () => {
    const response = await request(app)
      .get("/api/portfolio");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.currency).toBe("INR");
    expect(response.body.holdings).toHaveLength(2);
  });

  test("should filter holdings by logged-in user", async () => {
    await request(app).get("/api/portfolio");

    expect(Holding.find).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
    });
  });

  test("should sort holdings alphabetically", async () => {
    await request(app).get("/api/portfolio");

    const query = Holding.find.mock.results[0].value;

    expect(query.sort).toHaveBeenCalledWith({
      symbol: 1,
    });
  });

  test("should calculate invested value correctly", async () => {
    const response = await request(app)
      .get("/api/portfolio");

    expect(response.body.holdings[0].investedValue).toBe(20000);
    expect(response.body.holdings[1].investedValue).toBe(15000);
    expect(response.body.totalInvestedValue).toBe(35000);
  });

  test("should return empty portfolio when user has no holdings", async () => {
    const query = {
      sort: jest.fn().mockResolvedValue([]),
    };

    Holding.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/portfolio");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.totalInvestedValue).toBe(0);
    expect(response.body.holdings).toEqual([]);
  });

  test("should round invested values to two decimal places", async () => {
    const query = {
      sort: jest.fn().mockResolvedValue([
        {
          symbol: "TCS",
          quantity: 3,
          averagePrice: 100.123,
        },
      ]),
    };

    Holding.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/portfolio");

    expect(response.body.holdings[0].investedValue).toBe(300.37);
    expect(response.body.totalInvestedValue).toBe(300.37);
  });
});
