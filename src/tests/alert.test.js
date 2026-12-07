
const request = require("supertest");

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

jest.mock("../models/Alert", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
}));

const app = require("../app");
const Alert = require("../models/Alert");

describe("Alerts API Tests", () => {
  const alertId = "507f1f77bcf86cd799439012";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should create alert successfully", async () => {
    Alert.create.mockResolvedValue({
      _id: alertId,
      symbol: "TCS",
      targetPrice: 4000,
      condition: "ABOVE",
    });

    const response = await request(app)
      .post("/api/alerts")
      .send({
        symbol: "TCS",
        targetPrice: 4000,
        condition: "ABOVE",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.alert.symbol).toBe("TCS");

    expect(Alert.create).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
      symbol: "TCS",
      targetPrice: 4000,
      condition: "ABOVE",
    });
  });

  test("should reject invalid alert condition", async () => {
    const response = await request(app)
      .post("/api/alerts")
      .send({
        symbol: "TCS",
        targetPrice: 4000,
        condition: "EQUAL",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(Alert.create).not.toHaveBeenCalled();
  });

  test("should reject missing target price", async () => {
    const response = await request(app)
      .post("/api/alerts")
      .send({
        symbol: "TCS",
        condition: "ABOVE",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Alert.create).not.toHaveBeenCalled();
  });

  test("should fetch alerts successfully", async () => {
    const mockAlerts = [
      { symbol: "TCS", targetPrice: 4000 },
      { symbol: "INFY", targetPrice: 1800 },
    ];

    const query = {
      sort: jest.fn().mockResolvedValue(mockAlerts),
    };

    Alert.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/alerts");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.alerts).toHaveLength(2);

    expect(Alert.find).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
    });

    expect(query.sort).toHaveBeenCalledWith({
      createdAt: -1,
    });
  });

  test("should return empty alerts list", async () => {
    const query = {
      sort: jest.fn().mockResolvedValue([]),
    };

    Alert.find.mockReturnValue(query);

    const response = await request(app)
      .get("/api/alerts");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
    expect(response.body.alerts).toEqual([]);
  });

  test("should update alert status successfully", async () => {
    Alert.findOneAndUpdate.mockResolvedValue({
      _id: alertId,
      symbol: "TCS",
      isActive: false,
    });

    const response = await request(app)
      .put(`/api/alerts/${alertId}`)
      .send({
        isActive: false,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.alert.isActive).toBe(false);

    expect(Alert.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: alertId,
        user: "507f1f77bcf86cd799439011",
      },
      {
        isActive: false,
      },
      {
        new: true,
        runValidators: true,
      },
    );
  });

  test("should return 404 when alert is not found during update", async () => {
    Alert.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .put(`/api/alerts/${alertId}`)
      .send({
        isActive: true,
      });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Alert not found");
  });

  test("should delete alert successfully", async () => {
    Alert.findOneAndDelete.mockResolvedValue({
      _id: alertId,
      symbol: "TCS",
    });

    const response = await request(app)
      .delete(`/api/alerts/${alertId}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);

    expect(Alert.findOneAndDelete).toHaveBeenCalledWith({
      _id: alertId,
      user: "507f1f77bcf86cd799439011",
    });
  });

  test("should return 404 when alert is not found during deletion", async () => {
    Alert.findOneAndDelete.mockResolvedValue(null);

    const response = await request(app)
      .delete(`/api/alerts/${alertId}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Alert not found");
  });

  test("should reject invalid alert ID", async () => {
    const response = await request(app)
      .delete("/api/alerts/invalid-id");

    expect(response.statusCode).toBe(400);
    expect(Alert.findOneAndDelete).not.toHaveBeenCalled();
  });

  test("should reject invalid alert status", async () => {
    const response = await request(app)
      .put(`/api/alerts/${alertId}`)
      .send({
        isActive: "false",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(Alert.findOneAndUpdate).not.toHaveBeenCalled();
  });
});
