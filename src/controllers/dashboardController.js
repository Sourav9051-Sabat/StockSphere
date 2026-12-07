const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");
const Order = require("../models/Order");
const Watchlist = require("../models/Watchlist");
const Alert = require("../models/Alert");

const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const wallet = await Wallet.findOne({
      user: userId,
    });

    const holdings = await Holding.find({
      user: userId,
    });

    const totalOrders = await Order.countDocuments({
      user: userId,
    });

    const watchlistCount = await Watchlist.countDocuments({
      user: userId,
    });

    const activeAlerts = await Alert.countDocuments({
      user: userId,
      isActive: true,
      isTriggered: false,
    });

    let totalInvestedValue = 0;

    holdings.forEach((holding) => {
      totalInvestedValue += holding.quantity * holding.averagePrice;
    });

    res.status(200).json({
      success: true,
      dashboard: {
        walletBalance: wallet ? wallet.balance : 0,
        totalInvestedValue: Number(totalInvestedValue.toFixed(2)),
        totalHoldings: holdings.length,
        totalOrders,
        watchlistCount,
        activeAlerts,
        currency: "INR",
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
};
