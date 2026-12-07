const mongoose = require("mongoose");

const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");
const Order = require("../models/Order");
const Ledger = require("../models/Ledger");

const executeTrade = async (userId, symbol, orderType, quantity, price) => {
  const session = await mongoose.startSession();

  try {
    symbol = symbol.toUpperCase().trim();
    orderType = orderType.toUpperCase();

    if (!["BUY", "SELL"].includes(orderType)) {
      throw new Error("Invalid order type");
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Quantity must be a positive integer");
    }

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Invalid stock price");
    }

    const totalAmount = Number((quantity * price).toFixed(2));

    let result;

    await session.withTransaction(async () => {
      const wallet = await Wallet.findOne({
        user: userId,
      }).session(session);

      if (!wallet) {
        throw new Error("Wallet not found");
      }

      const balanceBefore = wallet.balance;

      const holding = await Holding.findOne({
        user: userId,
        symbol,
      }).session(session);

      let realizedProfitLoss = 0;

      if (orderType === "BUY") {
        if (wallet.balance < totalAmount) {
          throw new Error("Insufficient wallet balance");
        }

        wallet.balance = Number((wallet.balance - totalAmount).toFixed(2));

        if (holding) {
          const oldInvestment = holding.quantity * holding.averagePrice;
          const newQuantity = holding.quantity + quantity;

          holding.averagePrice = Number(
            ((oldInvestment + totalAmount) / newQuantity).toFixed(2),
          );

          holding.quantity = newQuantity;

          await holding.save({ session });
        } else {
          const newHolding = new Holding({
            user: userId,
            symbol,
            quantity,
            averagePrice: price,
          });

          await newHolding.save({ session });
        }
      } else {
        if (!holding || holding.quantity < quantity) {
          throw new Error("Insufficient stock quantity");
        }

        realizedProfitLoss = Number(
          ((price - holding.averagePrice) * quantity).toFixed(2),
        );

        wallet.balance = Number((wallet.balance + totalAmount).toFixed(2));

        holding.quantity -= quantity;

        if (holding.quantity === 0) {
          await holding.deleteOne({ session });
        } else {
          await holding.save({ session });
        }
      }

      await wallet.save({ session });

      const [order] = await Order.create(
        [
          {
            user: userId,
            symbol,
            orderType,
            quantity,
            price,
            totalAmount,
            realizedProfitLoss,
            status: "EXECUTED",
          },
        ],
        { session },
      );

      await Ledger.create(
        [
          {
            user: userId,
            wallet: wallet._id,
            transactionType: orderType,
            amount: totalAmount,
            balanceBefore,
            balanceAfter: wallet.balance,
            description: `${orderType} ${quantity} shares of ${symbol}`,
            order: order._id,
          },
        ],
        { session },
      );

      result = {
        order,
        wallet: {
          balance: wallet.balance,
          currency: wallet.currency,
        },
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  executeTrade,
};
