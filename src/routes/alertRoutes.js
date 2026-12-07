const express = require("express");
const router = express.Router();

const {
  createAlert,
  getAlerts,
  updateAlertStatus,
  deleteAlert,
} = require("../controllers/alertController");

const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const validateObjectId = require("../middleware/validateObjectId");

const { alertSchema } = require("../validators/alertValidator");
const { alertStatusSchema } = require("../validators/alertStatusValidator");

router.post("/", protect, validate(alertSchema), createAlert);
router.get("/", protect, getAlerts);
router.put(
  "/:id",
  protect,
  validateObjectId,
  validate(alertStatusSchema),
  updateAlertStatus,
);
router.delete("/:id", protect, validateObjectId, deleteAlert);

module.exports = router;
