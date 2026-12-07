const http = require("http");

const mockConnectDB = jest.fn();
const mockCheckPriceAlerts = jest.fn();
const mockInitializeSocket = jest.fn();
const mockDisconnect = jest.fn();
const mockSchedule = jest.fn();
const mockCronStop = jest.fn();
const mockSocketClose = jest.fn();

jest.mock("../config/db", () => mockConnectDB);

jest.mock("../services/alertMonitoringService", () => ({
  checkPriceAlerts: mockCheckPriceAlerts,
}));

jest.mock("../services/socketService", () => ({
  initializeSocket: mockInitializeSocket,
}));

jest.mock("mongoose", () => {
  const actualMongoose = jest.requireActual("mongoose");

  return {
    ...actualMongoose,
    disconnect: mockDisconnect,
  };
});

jest.mock("node-cron", () => ({
  schedule: mockSchedule,
}));

describe("Server Lifecycle Tests", () => {
  let serverModule;
  let env;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();

    env = require("../config/env");

    mockConnectDB.mockResolvedValue();
    mockDisconnect.mockResolvedValue();

    mockSchedule.mockReturnValue({
      stop: mockCronStop,
    });

    mockSocketClose.mockImplementation((server, callback) => {
      server.close(() => callback());
    });

    mockInitializeSocket.mockImplementation((server) => ({
      close: (callback) => {
        mockSocketClose(server, callback);
      },
    }));

    mockCheckPriceAlerts.mockResolvedValue({
      checkedAlerts: 0,
      checkedSymbols: 0,
      triggeredAlerts: 0,
    });

    serverModule = require("../server");
  });

  afterEach(async () => {
    if (serverModule) {
      await serverModule.shutdown("TEST");
    }
  });

  test("should export server functions without starting automatically", () => {
    expect(serverModule.startServer).toEqual(expect.any(Function));
    expect(serverModule.shutdown).toEqual(expect.any(Function));

    expect(mockConnectDB).not.toHaveBeenCalled();
  });

  test("should start the server after connecting to MongoDB", async () => {
    const server = await serverModule.startServer();

    expect(mockConnectDB).toHaveBeenCalledTimes(1);
    expect(mockInitializeSocket).toHaveBeenCalledTimes(1);
    expect(server.listening).toBe(true);
    expect(mockSchedule).toHaveBeenCalledTimes(1);
  });

  test("should disconnect MongoDB when startup fails", async () => {
    mockConnectDB.mockRejectedValueOnce(
      new Error("Database connection failed"),
    );

    await expect(serverModule.startServer()).rejects.toThrow(
      "Database connection failed",
    );

    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  test("should clean up resources when the port is already in use", async () => {
    const occupiedServer = http.createServer();
    const originalPort = env.PORT;

    await new Promise((resolve, reject) => {
      occupiedServer.once("error", reject);
      occupiedServer.listen(0, resolve);
    });

    try {
      // Use the same port for the StockSphere server.
      env.PORT = occupiedServer.address().port;

      expect(env.PORT).toBe(occupiedServer.address().port);

      await expect(serverModule.startServer()).rejects.toMatchObject({
        code: "EADDRINUSE",
      });

      expect(mockInitializeSocket).toHaveBeenCalledTimes(1);
      expect(mockSocketClose).toHaveBeenCalledTimes(1);
      expect(mockDisconnect).toHaveBeenCalledTimes(1);
    } finally {
      env.PORT = originalPort;

      await new Promise((resolve, reject) => {
        occupiedServer.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }
  });

  test("should stop monitoring and close the server during shutdown", async () => {
    await serverModule.startServer();

    await serverModule.shutdown("TEST");

    expect(mockCronStop).toHaveBeenCalledTimes(1);
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  test("should not disconnect MongoDB more than once during repeated shutdown calls", async () => {
    await serverModule.startServer();

    await serverModule.shutdown("TEST");
    await serverModule.shutdown("TEST");

    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  test("should wait for active price monitoring before disconnecting MongoDB", async () => {
    let finishMonitoring;

    mockCheckPriceAlerts.mockImplementationOnce(() => {
      return new Promise((resolve) => {
        finishMonitoring = resolve;
      });
    });

    await serverModule.startServer();

    const monitoringCallback = mockSchedule.mock.calls[0][1];
    const monitoringTask = monitoringCallback();

    await Promise.resolve();

    const shutdownPromise = serverModule.shutdown("TEST");

    expect(mockDisconnect).not.toHaveBeenCalled();

    finishMonitoring({
      checkedAlerts: 1,
      checkedSymbols: 1,
      triggeredAlerts: 0,
    });

    await monitoringTask;
    await shutdownPromise;

    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  test("should close the HTTP server during graceful shutdown", async () => {
    const server = await serverModule.startServer();

    expect(server.listening).toBe(true);

    await serverModule.shutdown("TEST");

    expect(server.listening).toBe(false);
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });
});
