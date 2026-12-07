
const Alert = require("../models/Alert");
const { getStockPrice } = require("./stockApiService");
const { sendUserNotification } = require("./socketService");

// Convert dashboard symbols to BSE symbols.
const normalizeSymbol = (symbol) => {
  const formattedSymbol = symbol.trim().toUpperCase();

  return formattedSymbol.includes(".")
    ? formattedSymbol
    : `${formattedSymbol}.BSE`;
};

const checkPriceAlerts = async () => {
  const activeAlerts = await Alert.find({
    isActive: true,
    isTriggered: false,
  });

  if (activeAlerts.length === 0) {
    return {
      checkedAlerts: 0,
      checkedSymbols: 0,
      triggeredAlerts: 0,
    };
  }

  // Fetch each unique normalized stock price only once per cycle.
  const symbols = [
    ...new Set(activeAlerts.map((alert) => normalizeSymbol(alert.symbol))),
  ];

  const stockPrices = new Map();

  for (const symbol of symbols) {
    try {
      const stockData = await getStockPrice(symbol);

      if (
        stockData &&
        Number.isFinite(Number(stockData.price)) &&
        Number(stockData.price) > 0
      ) {
        stockPrices.set(symbol, Number(stockData.price));
      }
    } catch (error) {
      console.error(`Unable to check price for ${symbol}:`, error.message);
    }
  }

  let triggeredAlerts = 0;

  for (const alert of activeAlerts) {
    const normalizedSymbol = normalizeSymbol(alert.symbol);
    const currentPrice = stockPrices.get(normalizedSymbol);

    if (currentPrice === undefined) {
      continue;
    }

    const conditionMet =
      alert.condition === "ABOVE"
        ? currentPrice >= alert.targetPrice
        : currentPrice <= alert.targetPrice;

    if (!conditionMet) {
      continue;
    }

    // Use the same timestamp in MongoDB and the notification.
    const triggeredAt = new Date();

    // Conditional update prevents duplicate triggering.
    const result = await Alert.updateOne(
      {
        _id: alert._id,
        isActive: true,
        isTriggered: false,
      },
      {
        $set: {
          isActive: false,
          isTriggered: true,
          triggeredAt,
        },
      },
    );

    // Notify only after the database update succeeds.
    if (result.modifiedCount > 0) {
      triggeredAlerts++;

      sendUserNotification(alert.user.toString(), {
        alertId: alert._id.toString(),
        symbol: alert.symbol,
        condition: alert.condition,
        targetPrice: alert.targetPrice,
        currentPrice,
        triggeredAt,
      });
    }
  }

  return {
    checkedAlerts: activeAlerts.length,
    checkedSymbols: symbols.length,
    triggeredAlerts,
  };
};

module.exports = {
  checkPriceAlerts,
};
