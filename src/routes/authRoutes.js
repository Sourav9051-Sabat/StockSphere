const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getMe,
} = require("../controllers/authController");

const validate = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../validators/authValidator");

const { authLimiter } = require("../middleware/rateLimiter");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", authLimiter, validate(registerSchema), registerUser);

router.post("/login", authLimiter, validate(loginSchema), loginUser);

router.get("/me", protect, getMe);

module.exports = router;
