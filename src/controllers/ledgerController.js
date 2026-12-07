const Ledger = require("../models/Ledger");

const getLedger = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

    const skip = (page - 1) * limit;

    const transactions = await Ledger.find({
      user: req.user._id,
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalTransactions = await Ledger.countDocuments({
      user: req.user._id,
    });

    res.status(200).json({
      success: true,
      count: transactions.length,
      totalTransactions,
      currentPage: page,
      totalPages: Math.ceil(totalTransactions / limit),
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLedger,
};
