

const dotenv = require("dotenv");

dotenv.config();

const requiredVariables = ["MONGO_URI", "JWT_SECRET"];

const missingVariables = requiredVariables.filter((variable) => {
  return !process.env[variable] || !process.env[variable].trim();
});

if (missingVariables.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingVariables.join(", ")}`
  );
}

const nodeEnv = process.env.NODE_ENV || "development";

const allowedEnvironments = [
  "development",
  "production",
  "test",
];

if (!allowedEnvironments.includes(nodeEnv)) {
  throw new Error("NODE_ENV must be development, production, or test");
}

const jwtSecret = process.env.JWT_SECRET;

if (nodeEnv === "production" && jwtSecret.length < 32) {
  throw new Error(
    "JWT_SECRET must contain at least 32 characters in production"
  );
}

const port = Number(process.env.PORT || 8080);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid number between 1 and 65535");
}

const env = {
  PORT: port,
  NODE_ENV: nodeEnv,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  ALPHA_VANTAGE_API_KEY: process.env.ALPHA_VANTAGE_API_KEY,
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
};

module.exports = env;
