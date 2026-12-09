
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");

const env = require("./config/env");

const { generalLimiter } = require("./middleware/rateLimiter");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const walletRoutes = require("./routes/walletRoutes");
const orderRoutes = require("./routes/orderRoutes");
const orderHistoryRoutes = require("./routes/orderHistoryRoutes");
const portfolioRoutes = require("./routes/portfolioRoutes");
const watchlistRoutes = require("./routes/watchlistRoutes");
const alertRoutes = require("./routes/alertRoutes");
const ledgerRoutes = require("./routes/ledgerRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const snapshotRoutes = require("./routes/snapshotRoutes");

const app = express();

const allowedOrigins = [
  env.FRONTEND_URL,
  "http://localhost:4173",
];

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

app.use(generalLimiter);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StockSphere API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/order-history", orderHistoryRoutes);
app.use("/api/portfolio", portfolioRoutes);
app.use("/api/watchlist", watchlistRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/ledger", ledgerRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/snapshots", snapshotRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
