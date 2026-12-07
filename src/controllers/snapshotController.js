const Snapshot = require("../models/Snapshot");
const Wallet = require("../models/Wallet");
const Holding = require("../models/Holding");

const createSnapshot = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const wallet = await Wallet.findOne({
      user: userId,
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    const holdings = await Holding.find({
      user: userId,
    });

    let investedValue = 0;

    holdings.forEach((holding) => {
      investedValue += holding.quantity * holding.averagePrice;
    });

    investedValue = Number(investedValue.toFixed(2));

    const cashBalance = wallet.balance;

    const totalValue = Number((cashBalance + investedValue).toFixed(2));

    const snapshot = await Snapshot.create({
      user: userId,
      totalValue,
      cashBalance,
      investedValue,
      profitLoss: 0,
    });

    res.status(201).json({
      success: true,
      message: "Portfolio snapshot created successfully",
      snapshot,
    });
  } catch (error) {
    next(error);
  }
};

const getSnapshots = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

    const skip = (page - 1) * limit;

    const snapshots = await Snapshot.find({
      user: req.user._id,
    })
      .sort({ recordedAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalSnapshots = await Snapshot.countDocuments({
      user: req.user._id,
    });

    res.status(200).json({
      success: true,
      count: snapshots.length,
      totalSnapshots,
      currentPage: page,
      totalPages: Math.ceil(totalSnapshots / limit),
      snapshots,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSnapshot,
  getSnapshots,
};
