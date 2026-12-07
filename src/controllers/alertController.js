const Alert = require("../models/Alert");

const createAlert = async (req, res, next) => {
  try {
    const { symbol, targetPrice, condition } = req.body;

    const alert = await Alert.create({
      user: req.user._id,
      symbol: symbol.toUpperCase(),
      targetPrice,
      condition,
    });

    res.status(201).json({
      success: true,
      message: "Price alert created successfully",
      alert,
    });
  } catch (error) {
    next(error);
  }
};

const getAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: alerts.length,
      alerts,
    });
  } catch (error) {
    next(error);
  }
};

const updateAlertStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    const alert = await Alert.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
      },
      {
        isActive,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Alert status updated successfully",
      alert,
    });
  } catch (error) {
    next(error);
  }
};

const deleteAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Alert deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAlert,
  getAlerts,
  updateAlertStatus,
  deleteAlert,
};
