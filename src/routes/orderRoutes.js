const express = require("express");
const router = express.Router();

const { createOrder } = require("../controllers/orderController");

const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { orderSchema } = require("../validators/orderValidator");

router.post("/", protect, validate(orderSchema), createOrder);

module.exports = router;
