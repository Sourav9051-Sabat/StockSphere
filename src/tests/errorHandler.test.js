
const express = require("express");
const request = require("supertest");

const errorHandler = require("../middleware/errorHandler");

describe("Error Handler Middleware", () => {
  const createTestApp = (error) => {
    const app = express();

    app.get("/test-error", (req, res, next) => {
      next(error);
    });

    app.use(errorHandler);

    return app;
  };

  test("should return 500 for an unexpected error", async () => {
    const app = createTestApp(
      new Error("Database connection failed"),
    );

    const response = await request(app).get("/test-error");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Internal Server Error",
    });
  });

  test("should return a custom 400 status code", async () => {
    const error = new Error("Invalid request");
    error.statusCode = 400;

    const app = createTestApp(error);

    const response = await request(app).get("/test-error");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: "Invalid request",
    });
  });

  test("should return a custom 503 status code", async () => {
    const error = new Error("Service unavailable");
    error.status = 503;

    const app = createTestApp(error);

    const response = await request(app).get("/test-error");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      message: "Service unavailable",
    });
  });

  test("should not expose internal error messages", async () => {
    const app = createTestApp(
      new Error("MongoDB password or internal details"),
    );

    const response = await request(app).get("/test-error");

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Internal Server Error");
    expect(response.body.message).not.toContain("MongoDB");
  });
});
