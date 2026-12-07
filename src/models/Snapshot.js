const mongoose = require("mongoose");

const snapshotSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    totalValue: {
      type: Number,
      required: true,
      min: 0,
    },

    cashBalance: {
      type: Number,
      required: true,
      min: 0,
    },

    investedValue: {
      type: Number,
      required: true,
      min: 0,
    },

    profitLoss: {
      type: Number,
      required: true,
    },

    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

snapshotSchema.index({ user: 1, recordedAt: -1 });

const Snapshot = mongoose.model("Snapshot", snapshotSchema);

module.exports = Snapshot;
