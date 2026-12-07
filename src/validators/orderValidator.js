
const Joi = require("joi");

const symbolPattern = /^(?=.*[A-Z])[A-Z0-9]+(?:[.-][A-Z0-9]+)*$/;

const orderSchema = Joi.object({
  symbol: Joi.string()
    .trim()
    .uppercase()
    .pattern(symbolPattern)
    .min(1)
    .max(20)
    .required(),

  orderType: Joi.string()
    .valid("BUY", "SELL")
    .required(),

  quantity: Joi.number()
    .integer()
    .min(1)
    .max(10000)
    .required(),
});

module.exports = { orderSchema };
