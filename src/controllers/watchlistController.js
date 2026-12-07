const Watchlist = require("../models/Watchlist");

const addToWatchlist = async (req, res, next) => {
  try {
    const { symbol } = req.body;

    const existingStock = await Watchlist.findOne({
      user: req.user._id,
      symbol: symbol.toUpperCase(),
    });

    if (existingStock) {
      return res.status(400).json({
        success: false,
        message: "Stock already exists in watchlist",
      });
    }

    const stock = await Watchlist.create({
      user: req.user._id,
      symbol: symbol.toUpperCase(),
    });

    res.status(201).json({
      success: true,
      message: "Stock added to watchlist",
      stock,
    });
  } catch (error) {
    next(error);
  }
};

const getWatchlist = async (req, res, next) => {
  try {
    const stocks = await Watchlist.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: stocks.length,
      stocks,
    });
  } catch (error) {
    next(error);
  }
};

const removeFromWatchlist = async (req, res, next) => {
  try {
    const stock = await Watchlist.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!stock) {
      return res.status(404).json({
        success: false,
        message: "Stock not found in watchlist",
      });
    }

    res.status(200).json({
      success: true,
      message: "Stock removed from watchlist",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
};
