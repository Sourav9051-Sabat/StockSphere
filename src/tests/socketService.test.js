const http = require("http");
const jwt = require("jsonwebtoken");
const { io: createClient } = require("socket.io-client");

const env = require("../config/env");
const {
  initializeSocket,
  sendUserNotification,
} = require("../services/socketService");

describe("Socket.IO Service Integration Tests", () => {
  let httpServer;
  let socketServer;
  let serverUrl;
  let clients = [];

  const createToken = (userId) => {
    return jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn: "1h" });
  };

  const connectClient = (token) => {
    return new Promise((resolve, reject) => {
      const client = createClient(serverUrl, {
        auth: token ? { token } : {},
        transports: ["websocket"],
        reconnection: false,
      });

      clients.push(client);

      client.once("connect", () => resolve(client));
      client.once("connect_error", (error) => reject(error));
    });
  };

  beforeAll(async () => {
    httpServer = http.createServer();

    socketServer = initializeSocket(httpServer);

    await new Promise((resolve) => {
      httpServer.listen(0, "127.0.0.1", resolve);
    });

    const port = httpServer.address().port;
    serverUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(() => {
    clients.forEach((client) => client.disconnect());
    clients = [];
  });

  afterAll(async () => {
    await new Promise((resolve) => {
      socketServer.close(resolve);
    });
  });

  test("should accept a connection with a valid JWT", async () => {
    const token = createToken("user1");

    const client = await connectClient(token);

    expect(client.connected).toBe(true);
  });

  test("should reject a connection without a JWT", async () => {
    await expect(connectClient(null)).rejects.toThrow(
      "Authentication token required",
    );
  });

  test("should reject a connection with an invalid JWT", async () => {
    await expect(connectClient("invalid-token")).rejects.toThrow(
      "Invalid or expired authentication token",
    );
  });

  test("should send notifications only to the specified user", async () => {
    const user1 = await connectClient(createToken("user1"));
    const user2 = await connectClient(createToken("user2"));

    let user2NotificationCount = 0;

    user2.on("priceAlertTriggered", () => {
      user2NotificationCount++;
    });

    const notificationPromise = new Promise((resolve) => {
      user1.once("priceAlertTriggered", resolve);
    });

    const notification = {
      alertId: "alert123",
      symbol: "TCS",
      condition: "ABOVE",
      targetPrice: 4000,
      currentPrice: 4100,
    };

    const result = sendUserNotification("user1", notification);

    expect(result).toBe(true);

    await expect(notificationPromise).resolves.toEqual(notification);

    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(user2NotificationCount).toBe(0);
  });
});
