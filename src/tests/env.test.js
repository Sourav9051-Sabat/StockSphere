
const originalEnv = process.env;

describe("Environment Configuration Tests", () => {
  beforeEach(() => {
    jest.resetModules();

    process.env = {
      ...originalEnv,
      MONGO_URI: "mongodb://localhost:27017/stocksphere",
      JWT_SECRET: "test-secret-key",
      NODE_ENV: "test",
      PORT: "8080",
    };

    jest.doMock("dotenv", () => ({
      config: jest.fn(),
    }));
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.dontMock("dotenv");
  });

  test("should load valid environment configuration", () => {
    const env = require("../config/env");

    expect(env.PORT).toBe(8080);
    expect(env.NODE_ENV).toBe("test");
    expect(env.MONGO_URI).toBe("mongodb://localhost:27017/stocksphere");
    expect(env.JWT_SECRET).toBe("test-secret-key");
  });

  test("should reject missing required environment variables", () => {
    process.env.MONGO_URI = "";

    expect(() => require("../config/env")).toThrow(
      "Missing required environment variables: MONGO_URI"
    );
  });

  test("should reject an unsupported NODE_ENV value", () => {
    process.env.NODE_ENV = "staging";

    expect(() => require("../config/env")).toThrow(
      "NODE_ENV must be development, production, or test"
    );
  });

  test("should reject an invalid PORT value", () => {
    process.env.PORT = "70000";

    expect(() => require("../config/env")).toThrow(
      "PORT must be a valid number between 1 and 65535"
    );
  });

  test("should reject a short JWT secret in production", () => {
    process.env.NODE_ENV = "production";
    process.env.JWT_SECRET = "short-secret";

    expect(() => require("../config/env")).toThrow(
      "JWT_SECRET must contain at least 32 characters in production"
    );
  });

  test("should accept a valid JWT secret in production", () => {
    process.env.NODE_ENV = "production";
    process.env.JWT_SECRET = "this-is-a-valid-production-secret-123";

    const env = require("../config/env");

    expect(env.NODE_ENV).toBe("production");
    expect(env.JWT_SECRET).toBe(
      "this-is-a-valid-production-secret-123"
    );
  });

  test("should use default values when optional variables are missing", () => {
    delete process.env.PORT;
    delete process.env.JWT_EXPIRES_IN;
    delete process.env.FRONTEND_URL;

    const env = require("../config/env");

    expect(env.PORT).toBe(8080);
    expect(env.JWT_EXPIRES_IN).toBe("7d");
    expect(env.FRONTEND_URL).toBe("http://localhost:5173");
  });
});
