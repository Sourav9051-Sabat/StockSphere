
const { executeTrade } = require("../services/tradeService");
const { getStockPrice } = require("../services/stockApiService");

// Normalize dashboard symbols to BSE symbols.
const normalizeSymbol = (symbol) => {
  if (typeof symbol !== "string" || !symbol.trim()) {
    throw new Error("Invalid stock symbol");
  }

  const formattedSymbol = symbol.trim().toUpperCase();

  return formattedSymbol.includes(".")
    ? formattedSymbol
    : `${formattedSymbol}.BSE`;
};

const isStockApiError = (message) => {
  const stockApiErrorMessages = [
    "Alpha Vantage",
    "rate limit",
    "API call frequency",
    "Stock price unavailable",
    "USD to INR exchange rate unavailable",
    "Network Error",
    "ECONNABORTED",
    "ECONNREFUSED",
    "ENOTFOUND",
    "ETIMEDOUT",
    "ECONNRESET",
  ];

  return stockApiErrorMessages.some((errorMessage) =>
    message.toLowerCase().includes(errorMessage.toLowerCase()),
  );
};

const createOrder = async (req, res, next) => {
  try {
    const { symbol, orderType, quantity } = req.body;

    console.log("[ORDER] Received:", {
      symbol,
      orderType,
      quantity,
    });

    const marketSymbol = normalizeSymbol(symbol);

    console.log("[ORDER] Fetching market price:", marketSymbol);

    const stockData = await getStockPrice(marketSymbol);

    console.log("[ORDER] Market price received:", stockData?.price);

    if (
      !stockData ||
      !Number.isFinite(stockData.price) ||
      stockData.price <= 0
    ) {
      return res.status(503).json({
        success: false,
        message: "Stock price is currently unavailable",
      });
    }

    // Keep the original dashboard symbol in the database.
    const result = await executeTrade(
      req.user._id,
      symbol.trim().toUpperCase(),
      orderType,
      quantity,
      stockData.price,
    );

    console.log("[ORDER] Trade executed successfully:", result.order._id);

    return res.status(201).json({
      success: true,
      message: "Order executed successfully",
      order: result.order,
      wallet: result.wallet,
    });
  } catch (error) {
    const errorMessage = error.message || "Unknown order error";

    console.error("[ORDER] Execution failed:", errorMessage);

    if (isStockApiError(errorMessage)) {
      return res.status(503).json({
        success: false,
        message:
          "Stock market service is currently unavailable. Please try again later.",
      });
    }

    const tradingValidationErrors = [
      "Invalid order type",
      "Invalid stock symbol",
      "Quantity must be a positive integer",
      "Invalid stock price",
      "Insufficient wallet balance",
      "Insufficient stock quantity",
    ];

    if (tradingValidationErrors.includes(errorMessage)) {
      return res.status(400).json({
        success: false,
        message: errorMessage,
      });
    }

    return next(error);
  }
};

module.exports = {
  createOrder,
};
