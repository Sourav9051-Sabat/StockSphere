const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    targetPrice: {
      type: Number,
      required: true,
      min: 0.01,
    },

    condition: {
      type: String,
      enum: ["ABOVE", "BELOW"],
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isTriggered: {
      type: Boolean,
      default: false,
    },

    triggeredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const Alert = mongoose.model("Alert", alertSchema);

module.exports = Alert;
