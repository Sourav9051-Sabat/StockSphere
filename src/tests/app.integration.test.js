const request = require("supertest");
const app = require("../app");

describe("Express Application Integration Tests", () => {
  test("should return API running message from root route", async () => {
    const response = await request(app).get("/");

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "StockSphere API is running",
    });
  });

  test("should return 404 for an unknown route", async () => {
    const response = await request(app).get("/api/this-route-does-not-exist");

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain("Route not found");
    expect(response.body.message).toContain("/api/this-route-does-not-exist");
  });

  test("should return JSON for an unknown route", async () => {
    const response = await request(app).get("/api/unknown-endpoint");

    expect(response.statusCode).toBe(404);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
  });

  test("should reject malformed JSON with 400 status", async () => {
    const response = await request(app)
      .post("/api/watchlist")
      .set("Content-Type", "application/json")
      .send('{"symbol":');

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid request");
  });

  test("should reject oversized JSON payloads with 413 status", async () => {
    const largePayload = {
      data: "a".repeat(11 * 1024),
    };

    const response = await request(app)
      .post("/api/watchlist")
      .send(largePayload);

    expect(response.statusCode).toBe(413);
    expect(response.body).toEqual({
      success: false,
      message: "Request payload is too large",
    });
  });
});
