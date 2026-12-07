const mongoose = require("mongoose");

const holdingSchema = new mongoose.Schema(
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

    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    averagePrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    realizedProfitLoss: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

holdingSchema.index({ user: 1, symbol: 1 }, { unique: true });

const Holding = mongoose.model("Holding", holdingSchema);

module.exports = Holding;
