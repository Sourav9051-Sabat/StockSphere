const express = require("express");
const router = express.Router();

const {
  createSnapshot,
  getSnapshots,
} = require("../controllers/snapshotController");

const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, createSnapshot);
router.get("/", protect, getSnapshots);

module.exports = router;
