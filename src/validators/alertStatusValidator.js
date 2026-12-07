
const Joi = require("joi");

const alertStatusSchema = Joi.object({
  isActive: Joi.boolean().strict().required(),
});

module.exports = {
  alertStatusSchema,
};

