
jest.mock("axios", () => ({
  get: jest.fn(),
}));

describe("Stock API Service Tests", () => {
  let axios;
  let env;
  let getStockPrice;
  let originalApiKey;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();

    // Avoid waiting 1.1 seconds between mocked API requests.
    jest.spyOn(global, "setTimeout").mockImplementation((callback) => {
      callback();
      return 0;
    });

    axios = require("axios");
    env = require("../config/env");
    originalApiKey = env.ALPHA_VANTAGE_API_KEY;

    getStockPrice = require("../services/stockApiService").getStockPrice;

    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    env.ALPHA_VANTAGE_API_KEY = originalApiKey;
    jest.restoreAllMocks();
  });

  test("should fetch an Indian stock price successfully", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "2575.00",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    const result = await getStockPrice("TCS.BSE");

    expect(result).toEqual({
      symbol: "TCS.BSE",
      price: 2575,
      originalPrice: 2575,
      currency: "INR",
      exchangeRate: 1,
      latestTradingDay: "2026-11-27",
    });

    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  test("should convert USD stock price into INR", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          "Global Quote": {
            "05. price": "10",
            "07. latest trading day": "2026-11-27",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          "Realtime Currency Exchange Rate": {
            "5. Exchange Rate": "85",
          },
        },
      });

    const result = await getStockPrice("AAPL");

    expect(result.price).toBe(850);
    expect(result.originalPrice).toBe(10);
    expect(result.currency).toBe("USD");
    expect(result.exchangeRate).toBe(85);

    expect(axios.get).toHaveBeenCalledTimes(2);
  });

  test("should use cached stock price for repeated requests", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "2575",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    const firstResult = await getStockPrice("TCS.BSE");
    const secondResult = await getStockPrice("TCS.BSE");

    expect(firstResult).toEqual(secondResult);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  test("should reject an empty stock symbol", async () => {
    await expect(getStockPrice("")).rejects.toThrow(
      "Stock symbol is required"
    );

    expect(axios.get).not.toHaveBeenCalled();
  });

  test("should reject when Alpha Vantage API key is missing", async () => {
    env.ALPHA_VANTAGE_API_KEY = undefined;

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "Alpha Vantage API key is missing"
    );

    expect(axios.get).not.toHaveBeenCalled();
  });

  test("should reject an invalid stock price", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "0",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "Invalid stock price received"
    );
  });

  test("should reject when stock quote is unavailable", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {},
      },
    });

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "Stock price unavailable"
    );
  });

  test("should handle Alpha Vantage API errors", async () => {
    axios.get.mockResolvedValue({
      data: {
        Note: "API call frequency limit reached",
      },
    });

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "API call frequency limit reached"
    );
  });

  test("should block API requests during rate-limit cooldown", async () => {
    axios.get.mockResolvedValue({
      data: {
        Note: "API call frequency limit reached",
      },
    });

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "API call frequency limit reached"
    );

    await expect(getStockPrice("INFY.BSE")).rejects.toThrow(
      "rate limit cooldown active"
    );

    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  test("should reject when USD to INR exchange rate is unavailable", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          "Global Quote": {
            "05. price": "10",
            "07. latest trading day": "2026-11-27",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          "Realtime Currency Exchange Rate": {},
        },
      });

    await expect(getStockPrice("AAPL")).rejects.toThrow(
      "USD to INR exchange rate unavailable"
    );
  });

  test("should reject an invalid exchange rate", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          "Global Quote": {
            "05. price": "10",
            "07. latest trading day": "2026-11-27",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          "Realtime Currency Exchange Rate": {
            "5. Exchange Rate": "0",
          },
        },
      });

    await expect(getStockPrice("AAPL")).rejects.toThrow(
      "Invalid exchange rate received"
    );
  });

  test("should handle Alpha Vantage Information errors", async () => {
    axios.get.mockResolvedValue({
      data: {
        Information: "Invalid API request",
      },
    });

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "Invalid API request"
    );
  });

  test("should handle Alpha Vantage Error Message responses", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Error Message": "Invalid stock symbol",
      },
    });

    await expect(getStockPrice("INVALID.BSE")).rejects.toThrow(
      "Invalid stock symbol"
    );
  });

  test("should handle network request failures", async () => {
    axios.get.mockRejectedValue(
      new Error("Network connection failed")
    );

    await expect(getStockPrice("TCS.BSE")).rejects.toThrow(
      "Network connection failed"
    );
  });

  test("should reuse the cached USD to INR exchange rate", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          "Global Quote": {
            "05. price": "10",
            "07. latest trading day": "2026-11-27",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          "Realtime Currency Exchange Rate": {
            "5. Exchange Rate": "85",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          "Global Quote": {
            "05. price": "20",
            "07. latest trading day": "2026-11-27",
          },
        },
      });

    const firstResult = await getStockPrice("AAPL");
    const secondResult = await getStockPrice("MSFT");

    expect(firstResult.price).toBe(850);
    expect(secondResult.price).toBe(1700);

    // Two stock quotes, but only one exchange-rate request.
    expect(axios.get).toHaveBeenCalledTimes(3);
  });

  test("should apply a 10-second timeout to API requests", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "2575",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    await getStockPrice("TCS.BSE");

    expect(axios.get).toHaveBeenCalledWith(
      "https://www.alphavantage.co/query",
      expect.objectContaining({
        timeout: 10000,
      })
    );
  });

  // Stock symbol validation tests

  test.each([
    "@@@",
    "12345",
    "TCS..BSE",
    ".TCS",
    "TCS-",
  ])("should reject invalid stock symbol: %s", async (symbol) => {
    await expect(getStockPrice(symbol)).rejects.toThrow(
      "Invalid stock symbol"
    );

    expect(axios.get).not.toHaveBeenCalled();
  });

  test("should normalize lowercase stock symbols to uppercase", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "2575",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    const result = await getStockPrice("tcs.bse");

    expect(result.symbol).toBe("TCS.BSE");
    expect(result.currency).toBe("INR");

    expect(axios.get).toHaveBeenCalledWith(
      "https://www.alphavantage.co/query",
      expect.objectContaining({
        params: expect.objectContaining({
          function: "GLOBAL_QUOTE",
          symbol: "TCS.BSE",
        }),
      })
    );
  });

  test("should treat NSE stocks as INR without exchange conversion", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "1500",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    const result = await getStockPrice("RELIANCE.NS");

    expect(result).toEqual({
      symbol: "RELIANCE.NS",
      price: 1500,
      originalPrice: 1500,
      currency: "INR",
      exchangeRate: 1,
      latestTradingDay: "2026-11-27",
    });

    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  test("should treat BSE stocks as INR without exchange conversion", async () => {
    axios.get.mockResolvedValue({
      data: {
        "Global Quote": {
          "05. price": "2575",
          "07. latest trading day": "2026-11-27",
        },
      },
    });

    const result = await getStockPrice("TCS.BSE");

    expect(result.currency).toBe("INR");
    expect(result.exchangeRate).toBe(1);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });
});
