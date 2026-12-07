const axios = require("axios");
const env = require("../config/env");

const BASE_URL = "https://www.alphavantage.co/query";
const API_REQUEST_TIMEOUT = 10000;

const STOCK_SYMBOL_PATTERN = /^(?=.*[A-Z])[A-Z0-9]+(?:[.-][A-Z0-9]+)*$/;

// Cache successful stock prices for 5 minutes.
const stockPriceCache = new Map();
const STOCK_CACHE_DURATION = 5 * 60 * 1000;

// Cache USD to INR exchange rate for one hour.
let exchangeRateCache = {
  rate: null,
  updatedAt: 0,
};

const EXCHANGE_CACHE_DURATION = 60 * 60 * 1000;

// Prevent duplicate requests for the same stock.
const pendingStockRequests = new Map();

// Keep at least 1.1 seconds between API requests.
let lastRequestTime = 0;
let requestQueue = Promise.resolve();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Rate-limit protection.
const RATE_LIMIT_COOLDOWN = 5 * 60 * 1000;
const DAILY_LIMIT_COOLDOWN = 24 * 60 * 60 * 1000;

let rateLimitUntil = 0;

const isRateLimitError = (message) => {
  const text = String(message).toLowerCase();

  return (
    text.includes("rate limit") ||
    text.includes("call frequency") ||
    text.includes("requests per minute") ||
    text.includes("requests per day") ||
    text.includes("1 request per second") ||
    text.includes("25 requests per day") ||
    text.includes("daily limit")
  );
};

const getCooldownDuration = (message) => {
  const text = String(message).toLowerCase();

  if (
    text.includes("requests per day") ||
    text.includes("25 requests per day") ||
    text.includes("daily limit")
  ) {
    return DAILY_LIMIT_COOLDOWN;
  }

  return RATE_LIMIT_COOLDOWN;
};

// Make API requests safely.
const makeApiRequest = async (params) => {
  const request = async () => {
    if (Date.now() < rateLimitUntil) {
      throw new Error(
        `Stock API rate limit cooldown active. Try again after ${new Date(
          rateLimitUntil,
        ).toLocaleString()}.`,
      );
    }

    const elapsed = Date.now() - lastRequestTime;

    if (elapsed < 1100) {
      await delay(1100 - elapsed);
    }

    lastRequestTime = Date.now();

    const response = await axios.get(BASE_URL, {
      params: {
        ...params,
        apikey: env.ALPHA_VANTAGE_API_KEY,
      },
      timeout: API_REQUEST_TIMEOUT,
    });

    const data = response.data;

    if (data.Note || data.Information || data["Error Message"]) {
      const message = data.Note || data.Information || data["Error Message"];

      if (isRateLimitError(message)) {
        rateLimitUntil = Date.now() + getCooldownDuration(message);

        console.warn(
          `Stock API rate limit reached. Requests paused until ${new Date(
            rateLimitUntil,
          ).toLocaleString()}.`,
        );
      }

      throw new Error(message);
    }

    return data;
  };

  const result = requestQueue.then(request, request);

  requestQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
};

// Get USD to INR exchange rate.
const getExchangeRate = async () => {
  const now = Date.now();

  if (
    exchangeRateCache.rate &&
    now - exchangeRateCache.updatedAt < EXCHANGE_CACHE_DURATION
  ) {
    return exchangeRateCache.rate;
  }

  const data = await makeApiRequest({
    function: "CURRENCY_EXCHANGE_RATE",
    from_currency: "USD",
    to_currency: "INR",
  });

  const exchangeData = data["Realtime Currency Exchange Rate"];

  if (!exchangeData || !exchangeData["5. Exchange Rate"]) {
    throw new Error("USD to INR exchange rate unavailable");
  }

  const rate = Number(exchangeData["5. Exchange Rate"]);

  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error("Invalid exchange rate received");
  }

  exchangeRateCache = {
    rate,
    updatedAt: Date.now(),
  };

  return rate;
};

// Fetch stock price.
const fetchStockPrice = async (formattedSymbol) => {
  if (!env.ALPHA_VANTAGE_API_KEY) {
    throw new Error("Alpha Vantage API key is missing");
  }

  const now = Date.now();

  // Use fresh cached price.
  const cachedStock = stockPriceCache.get(formattedSymbol);

  if (cachedStock && now - cachedStock.updatedAt < STOCK_CACHE_DURATION) {
    console.log(`Using fresh cached stock price for ${formattedSymbol}`);

    return cachedStock.data;
  }

  // Fetch stock quote.
  const quoteData = await makeApiRequest({
    function: "GLOBAL_QUOTE",
    symbol: formattedSymbol,
  });

  const quote = quoteData["Global Quote"];

  if (!quote || !quote["05. price"]) {
    throw new Error(`Stock price unavailable for ${formattedSymbol}`);
  }

  const originalPrice = Number(quote["05. price"]);

  if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
    throw new Error("Invalid stock price received");
  }

  // Identify currency.
  const isIndianStock =
    formattedSymbol.endsWith(".BSE") || formattedSymbol.endsWith(".NS");

  const currency = isIndianStock ? "INR" : "USD";

  let exchangeRate = 1;
  let priceInINR = originalPrice;

  // Convert USD prices to INR.
  if (currency === "USD") {
    exchangeRate = await getExchangeRate();

    priceInINR = Number((originalPrice * exchangeRate).toFixed(2));
  }

  const stockData = {
    symbol: formattedSymbol,
    price: priceInINR,
    originalPrice,
    currency,
    exchangeRate,
    latestTradingDay: quote["07. latest trading day"],
  };

  // Cache only successful prices.
  stockPriceCache.set(formattedSymbol, {
    data: stockData,
    updatedAt: Date.now(),
  });

  return stockData;
};

// Public stock-price function.
const getStockPrice = async (symbol) => {
  try {
    if (typeof symbol !== "string") {
      throw new Error("A valid stock symbol is required");
    }

    const formattedSymbol = symbol.trim().toUpperCase();

    if (!formattedSymbol) {
      throw new Error("Stock symbol is required");
    }

    if (
      formattedSymbol.length > 20 ||
      !STOCK_SYMBOL_PATTERN.test(formattedSymbol)
    ) {
      throw new Error("Invalid stock symbol");
    }

    // Reuse an existing request for the same stock.
    if (pendingStockRequests.has(formattedSymbol)) {
      return await pendingStockRequests.get(formattedSymbol);
    }

    const request = fetchStockPrice(formattedSymbol);

    pendingStockRequests.set(formattedSymbol, request);

    try {
      return await request;
    } finally {
      pendingStockRequests.delete(formattedSymbol);
    }
  } catch (error) {
    console.error("Stock API error:", error.message);

    // Never use stale prices for paper trades.
    throw new Error(error.message || "Unable to fetch stock price");
  }
};

module.exports = {
  getStockPrice,
};
