jest.mock("../models/Alert", () => ({
  find: jest.fn(),
  updateOne: jest.fn(),
}));

jest.mock("../services/stockApiService", () => ({
  getStockPrice: jest.fn(),
}));

jest.mock("../services/socketService", () => ({
  sendUserNotification: jest.fn(),
}));

const Alert = require("../models/Alert");
const { getStockPrice } = require("../services/stockApiService");
const { sendUserNotification } = require("../services/socketService");

const { checkPriceAlerts } = require("../services/alertMonitoringService");

describe("Alert Monitoring Service Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return zero when no active alerts exist", async () => {
    Alert.find.mockResolvedValue([]);

    const result = await checkPriceAlerts();

    expect(result).toEqual({
      checkedAlerts: 0,
      checkedSymbols: 0,
      triggeredAlerts: 0,
    });

    expect(getStockPrice).not.toHaveBeenCalled();
    expect(sendUserNotification).not.toHaveBeenCalled();
  });

  test("should trigger an ABOVE alert when price reaches target", async () => {
    const alert = {
      _id: "alert1",
      user: "user1",
      symbol: "TCS",
      targetPrice: 4000,
      condition: "ABOVE",
    };

    Alert.find.mockResolvedValue([alert]);
    getStockPrice.mockResolvedValue({ price: 4000 });
    Alert.updateOne.mockResolvedValue({ modifiedCount: 1 });

    const result = await checkPriceAlerts();

    expect(Alert.updateOne).toHaveBeenCalledWith(
      {
        _id: "alert1",
        isActive: true,
        isTriggered: false,
      },
      {
        $set: expect.objectContaining({
          isActive: false,
          isTriggered: true,
          triggeredAt: expect.any(Date),
        }),
      },
    );

    expect(result.triggeredAlerts).toBe(1);

    expect(sendUserNotification).toHaveBeenCalledWith(
      "user1",
      expect.objectContaining({
        alertId: "alert1",
        symbol: "TCS",
        condition: "ABOVE",
        targetPrice: 4000,
        currentPrice: 4000,
        triggeredAt: expect.any(Date),
      }),
    );
  });

  test("should trigger a BELOW alert when price reaches target", async () => {
    const alert = {
      _id: "alert2",
      user: "user2",
      symbol: "INFY",
      targetPrice: 2000,
      condition: "BELOW",
    };

    Alert.find.mockResolvedValue([alert]);
    getStockPrice.mockResolvedValue({ price: 1900 });
    Alert.updateOne.mockResolvedValue({ modifiedCount: 1 });

    const result = await checkPriceAlerts();

    expect(Alert.updateOne).toHaveBeenCalledTimes(1);
    expect(result.triggeredAlerts).toBe(1);

    expect(sendUserNotification).toHaveBeenCalledWith(
      "user2",
      expect.objectContaining({
        symbol: "INFY",
        condition: "BELOW",
        currentPrice: 1900,
      }),
    );
  });

  test("should not trigger an alert when condition is not met", async () => {
    const alert = {
      _id: "alert3",
      user: "user3",
      symbol: "TCS",
      targetPrice: 4000,
      condition: "ABOVE",
    };

    Alert.find.mockResolvedValue([alert]);
    getStockPrice.mockResolvedValue({ price: 3500 });

    const result = await checkPriceAlerts();

    expect(Alert.updateOne).not.toHaveBeenCalled();
    expect(sendUserNotification).not.toHaveBeenCalled();
    expect(result.triggeredAlerts).toBe(0);
  });

  test("should fetch each unique stock symbol only once", async () => {
    Alert.find.mockResolvedValue([
      {
        _id: "alert4",
        user: "user4",
        symbol: "TCS",
        targetPrice: 4000,
        condition: "ABOVE",
      },
      {
        _id: "alert5",
        user: "user5",
        symbol: "TCS",
        targetPrice: 3000,
        condition: "BELOW",
      },
    ]);

    getStockPrice.mockResolvedValue({ price: 4000 });
    Alert.updateOne.mockResolvedValue({ modifiedCount: 1 });

    const result = await checkPriceAlerts();

    expect(getStockPrice).toHaveBeenCalledTimes(1);
    expect(getStockPrice).toHaveBeenCalledWith("TCS.BSE");
    expect(result.checkedSymbols).toBe(1);
  });

  test("should continue monitoring when one stock API request fails", async () => {
    Alert.find.mockResolvedValue([
      {
        _id: "alert6",
        user: "user6",
        symbol: "TCS",
        targetPrice: 4000,
        condition: "ABOVE",
      },
      {
        _id: "alert7",
        user: "user7",
        symbol: "INFY",
        targetPrice: 2000,
        condition: "ABOVE",
      },
    ]);

    getStockPrice
      .mockRejectedValueOnce(new Error("API unavailable"))
      .mockResolvedValueOnce({ price: 2500 });

    Alert.updateOne.mockResolvedValue({ modifiedCount: 1 });

    const result = await checkPriceAlerts();

    expect(getStockPrice).toHaveBeenCalledTimes(2);
    expect(Alert.updateOne).toHaveBeenCalledTimes(1);
    expect(result.triggeredAlerts).toBe(1);
    expect(sendUserNotification).toHaveBeenCalledTimes(1);
    expect(sendUserNotification).toHaveBeenCalledWith(
      "user7",
      expect.objectContaining({
        symbol: "INFY",
      }),
    );
  });

  test("should not send notification when database update fails", async () => {
    const alert = {
      _id: "alert8",
      user: "user8",
      symbol: "TCS",
      targetPrice: 4000,
      condition: "ABOVE",
    };

    Alert.find.mockResolvedValue([alert]);
    getStockPrice.mockResolvedValue({ price: 4500 });
    Alert.updateOne.mockResolvedValue({ modifiedCount: 0 });

    const result = await checkPriceAlerts();

    expect(result.triggeredAlerts).toBe(0);
    expect(sendUserNotification).not.toHaveBeenCalled();
  });
});

