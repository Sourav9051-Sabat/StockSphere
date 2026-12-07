
const { orderSchema } = require("../validators/orderValidator");

describe("Order Validator Tests", () => {
  const validOrder = {
    symbol: "TCS",
    orderType: "BUY",
    quantity: 2,
  };

  test.each([
    "TCS",
    "AAPL",
    "TCS.BSE",
    "RELIANCE.NS",
    "BRK-B",
  ])("should accept valid stock symbol: %s", (symbol) => {
    const result = orderSchema.validate({
      ...validOrder,
      symbol,
    });

    expect(result.error).toBeUndefined();
  });

  test.each([
    "@@@",
    "12345",
    "TCS..BSE",
    ".TCS",
    "TCS-",
    "",
  ])("should reject invalid stock symbol: %s", (symbol) => {
    const result = orderSchema.validate({
      ...validOrder,
      symbol,
    });

    expect(result.error).toBeDefined();
  });

  test("should convert lowercase symbols to uppercase", () => {
    const result = orderSchema.validate({
      ...validOrder,
      symbol: "tcs",
    });

    expect(result.error).toBeUndefined();
    expect(result.value.symbol).toBe("TCS");
  });

  test("should reject symbols longer than 20 characters", () => {
    const result = orderSchema.validate({
      ...validOrder,
      symbol: "ABCDEFGHIJKLMNOPQRSTU",
    });

    expect(result.error).toBeDefined();
  });
});
