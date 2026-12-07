const express = require("express");
const router = express.Router();

const {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
} = require("../controllers/watchlistController");

const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const validateObjectId = require("../middleware/validateObjectId");
const { watchlistSchema } = require("../validators/watchlistValidator");

router.post("/", protect, validate(watchlistSchema), addToWatchlist);
router.get("/", protect, getWatchlist);
router.delete("/:id", protect, validateObjectId, removeFromWatchlist);

module.exports = router;
