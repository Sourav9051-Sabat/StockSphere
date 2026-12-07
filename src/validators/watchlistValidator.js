const Joi = require("joi");

const watchlistSchema = Joi.object({
  symbol: Joi.string().trim().uppercase().min(1).max(20).required(),
});

module.exports = {
  watchlistSchema,
};
