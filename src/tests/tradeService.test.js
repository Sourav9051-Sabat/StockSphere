
const mongoose = require("mongoose");

const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");
const Order = require("../models/Order");
const Ledger = require("../models/Ledger");

const { executeTrade } = require("../services/tradeService");

jest.mock("../models/Wallet");
jest.mock("../models/Holding");
jest.mock("../models/Order");
jest.mock("../models/Ledger");

describe("Trade Service Tests", () => {
  const userId = new mongoose.Types.ObjectId();

  let session;
  let wallet;
  let holding;

  beforeEach(() => {
    jest.clearAllMocks();

    session = {
      withTransaction: jest.fn(async (callback) => callback()),
      endSession: jest.fn(),
    };

    jest.spyOn(mongoose, "startSession").mockResolvedValue(session);

    wallet = {
      _id: new mongoose.Types.ObjectId(),
      balance: 100000,
      currency: "INR",
      save: jest.fn().mockResolvedValue(true),
    };

    holding = null;

    Wallet.findOne.mockReturnValue({
      session: jest.fn().mockResolvedValue(wallet),
    });

    Holding.findOne.mockReturnValue({
      session: jest.fn().mockImplementation(async () => holding),
    });

    Holding.prototype.save = jest.fn().mockResolvedValue(true);
    Holding.prototype.deleteOne = jest.fn().mockResolvedValue(true);

    Holding.mockImplementation((data) => ({
      ...data,
      save: jest.fn().mockResolvedValue(true),
    }));

    Order.create.mockResolvedValue([
      {
        _id: new mongoose.Types.ObjectId(),
        orderType: "BUY",
      },
    ]);

    Ledger.create.mockResolvedValue([
      { _id: new mongoose.Types.ObjectId() },
    ]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("should reject BUY with insufficient wallet balance", async () => {
    wallet.balance = 100;

    await expect(
      executeTrade(userId, "IBM", "BUY", 2, 100),
    ).rejects.toThrow("Insufficient wallet balance");

    expect(Order.create).not.toHaveBeenCalled();
  });

  test("should reject SELL when holding is insufficient", async () => {
    holding = {
      quantity: 1,
      averagePrice: 100,
    };

    await expect(
      executeTrade(userId, "IBM", "SELL", 2, 120),
    ).rejects.toThrow("Insufficient stock quantity");

    expect(Order.create).not.toHaveBeenCalled();
  });

  test("should execute BUY successfully", async () => {
    const result = await executeTrade(userId, "IBM", "BUY", 2, 100);

    expect(wallet.balance).toBe(99800);
    expect(result.wallet.balance).toBe(99800);

    expect(Order.create).toHaveBeenCalled();
    expect(Ledger.create).toHaveBeenCalled();
  });

  test("should execute SELL successfully", async () => {
    holding = {
      quantity: 5,
      averagePrice: 100,
      save: jest.fn().mockResolvedValue(true),
    };

    const result = await executeTrade(userId, "IBM", "SELL", 2, 120);

    expect(wallet.balance).toBe(100240);
    expect(result.wallet.balance).toBe(100240);

    expect(holding.quantity).toBe(3);

    expect(Order.create).toHaveBeenCalled();
    expect(Ledger.create).toHaveBeenCalled();
  });

  test("should delete holding when all shares are sold", async () => {
    holding = {
      quantity: 2,
      averagePrice: 100,
      deleteOne: jest.fn().mockResolvedValue(true),
    };

    await executeTrade(userId, "IBM", "SELL", 2, 120);

    expect(holding.quantity).toBe(0);
    expect(holding.deleteOne).toHaveBeenCalledWith({ session });
  });

  test("should calculate average purchase price correctly", async () => {
    holding = {
      quantity: 2,
      averagePrice: 100,
      save: jest.fn().mockResolvedValue(true),
    };

    await executeTrade(userId, "IBM", "BUY", 2, 200);

    expect(holding.quantity).toBe(4);
    expect(holding.averagePrice).toBe(150);
    expect(holding.save).toHaveBeenCalledWith({ session });
  });

  test("should reject invalid order type", async () => {
    await expect(
      executeTrade(userId, "IBM", "HOLD", 2, 100),
    ).rejects.toThrow("Invalid order type");
  });

  test("should reject invalid quantity", async () => {
    await expect(
      executeTrade(userId, "IBM", "BUY", 0, 100),
    ).rejects.toThrow("Quantity must be a positive integer");
  });

  test("should reject invalid stock price", async () => {
    await expect(
      executeTrade(userId, "IBM", "BUY", 2, -100),
    ).rejects.toThrow("Invalid stock price");
  });

  test("should reject trade when wallet is missing", async () => {
    Wallet.findOne.mockReturnValue({
      session: jest.fn().mockResolvedValue(null),
    });

    await expect(
      executeTrade(userId, "IBM", "BUY", 2, 100),
    ).rejects.toThrow("Wallet not found");

    expect(Order.create).not.toHaveBeenCalled();
    expect(Ledger.create).not.toHaveBeenCalled();
  });
});
