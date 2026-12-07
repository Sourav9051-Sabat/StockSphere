const Holding = require("../models/Holding");

const getPortfolio = async (req, res, next) => {
  try {
    const holdings = await Holding.find({
      user: req.user._id,
    }).sort({ symbol: 1 });

    let totalInvestedValue = 0;

    const portfolio = holdings.map((holding) => {
      const investedValue = Number(
        (holding.quantity * holding.averagePrice).toFixed(2),
      );

      totalInvestedValue += investedValue;

      return {
        symbol: holding.symbol,
        quantity: holding.quantity,
        averagePrice: holding.averagePrice,
        investedValue,
      };
    });

    res.status(200).json({
      success: true,
      count: portfolio.length,
      totalInvestedValue: Number(totalInvestedValue.toFixed(2)),
      currency: "INR",
      holdings: portfolio,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPortfolio,
};
