
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../services/stockApiService", () => ({
  getStockPrice: jest.fn(),
}));

jest.mock("../services/tradeService", () => ({
  executeTrade: jest.fn(),
}));

const app = require("../app");

const { getStockPrice } = require("../services/stockApiService");
const { executeTrade } = require("../services/tradeService");

describe("Order API Tests", () => {
  const userId = "507f1f77bcf86cd799439011";

  const orderDetails = {
    symbol: "TCS",
    orderType: "BUY",
    quantity: 2,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    getStockPrice.mockResolvedValue({
      symbol: "TCS",
      price: 4000,
    });

    executeTrade.mockResolvedValue({
      order: {
        symbol: "TCS",
        orderType: "BUY",
        quantity: 2,
        price: 4000,
        totalAmount: 8000,
      },
      wallet: {
        balance: 92000,
      },
    });
  });

  test("should execute BUY order successfully", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Order executed successfully");

    expect(getStockPrice).toHaveBeenCalledWith("TCS.BSE");

    expect(executeTrade).toHaveBeenCalledWith(
      userId,
      "TCS",
      "BUY",
      2,
      4000
    );

    expect(response.body.order.price).toBe(4000);
    expect(response.body.order.totalAmount).toBe(8000);
    expect(response.body.wallet.balance).toBe(92000);
  });

  test("should execute SELL order successfully", async () => {
    executeTrade.mockResolvedValue({
      order: {
        symbol: "TCS",
        orderType: "SELL",
        quantity: 1,
        price: 4000,
        totalAmount: 4000,
      },
      wallet: {
        balance: 96000,
      },
    });

    const response = await request(app)
      .post("/api/orders")
      .send({
        symbol: "TCS",
        orderType: "SELL",
        quantity: 1,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);

    expect(getStockPrice).toHaveBeenCalledWith("TCS.BSE");

    expect(executeTrade).toHaveBeenCalledWith(
      userId,
      "TCS",
      "SELL",
      1,
      4000
    );

    expect(response.body.order.price).toBe(4000);
  });

  test("should reject invalid order type", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({
        ...orderDetails,
        orderType: "HOLD",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation failed");

    expect(getStockPrice).not.toHaveBeenCalled();
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should reject order with missing quantity", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({
        symbol: "TCS",
        orderType: "BUY",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation failed");

    expect(getStockPrice).not.toHaveBeenCalled();
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should return 503 when stock price is unavailable", async () => {
    getStockPrice.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "Stock price is currently unavailable"
    );

    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should reject order when wallet balance is insufficient", async () => {
    executeTrade.mockRejectedValue(
      new Error("Insufficient wallet balance")
    );

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Insufficient wallet balance");

    expect(executeTrade).toHaveBeenCalledWith(
      userId,
      "TCS",
      "BUY",
      2,
      4000
    );
  });

  test("should return 503 when stock price service fails", async () => {
    getStockPrice.mockRejectedValue(
      new Error("Stock price unavailable")
    );

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should return 503 when Alpha Vantage rate limit is reached", async () => {
    getStockPrice.mockRejectedValue(
      new Error("Alpha Vantage rate limit reached")
    );

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should return 503 when network connection fails", async () => {
    getStockPrice.mockRejectedValue(
      new Error("Network Error")
    );

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should return 503 when exchange rate is unavailable", async () => {
    getStockPrice.mockRejectedValue(
      new Error("USD to INR exchange rate unavailable")
    );

    const response = await request(app)
      .post("/api/orders")
      .send({
        ...orderDetails,
        symbol: "AAPL",
      });

    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should return 503 when stock price is invalid", async () => {
    getStockPrice.mockResolvedValue({
      symbol: "TCS",
      price: 0,
    });

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should pass unexpected errors to the global error handler", async () => {
    getStockPrice.mockRejectedValue(
      new Error("Unexpected database failure")
    );

    const response = await request(app)
      .post("/api/orders")
      .send(orderDetails);

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Internal Server Error");

    expect(executeTrade).not.toHaveBeenCalled();
  });

  test("should return 400 when selling more shares than available", async () => {
    executeTrade.mockRejectedValue(
      new Error("Insufficient stock quantity")
    );

    const response = await request(app)
      .post("/api/orders")
      .send({
        ...orderDetails,
        orderType: "SELL",
        quantity: 100,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Insufficient stock quantity");
  });
});



