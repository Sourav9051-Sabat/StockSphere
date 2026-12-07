const express = require("express");
const router = express.Router();

const { getOrderHistory } = require("../controllers/orderHistoryController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getOrderHistory);

module.exports = router;
