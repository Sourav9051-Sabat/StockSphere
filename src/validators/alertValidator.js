const Joi = require("joi");

const alertSchema = Joi.object({
  symbol: Joi.string().trim().uppercase().min(1).max(20).required(),
  targetPrice: Joi.number().positive().required(),
  condition: Joi.string().valid("ABOVE", "BELOW").required(),
});

module.exports = {
  alertSchema,
};
