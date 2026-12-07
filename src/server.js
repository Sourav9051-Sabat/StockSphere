
const env = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");
const cron = require("node-cron");
const mongoose = require("mongoose");
const http = require("http");

const { checkPriceAlerts } = require("./services/alertMonitoringService");

const { initializeSocket } = require("./services/socketService");

let server;
let io;
let alertMonitoringTask;
let monitoringPromise = null;
let shutdownPromise = null;

const closeHttpServer = async () => {
  if (!server || !server.listening) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
};

const closeSocketServer = async () => {
  if (!io) {
    return;
  }

  const socketServer = io;

  await new Promise((resolve, reject) => {
    try {
      socketServer.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    } catch (error) {
      reject(error);
    }
  });

  io = null;
};

const cleanupStartupResources = async () => {
  if (alertMonitoringTask) {
    alertMonitoringTask.stop();
    alertMonitoringTask = null;
  }

  try {
    // Close Socket.IO and its underlying HTTP server.
    await closeSocketServer();
  } catch (error) {
    console.error("Socket.IO startup cleanup failed:", error.message);
  }

  try {
    // Close HTTP server if it is still listening.
    await closeHttpServer();
  } catch (error) {
    console.error("HTTP server startup cleanup failed:", error.message);
  }

  server = null;

  try {
    await mongoose.disconnect();
  } catch (error) {
    console.error("MongoDB startup cleanup failed:", error.message);
  }
};

const startServer = async () => {
  try {
    await connectDB();

    server = http.createServer(app);
    io = initializeSocket(server);

    await new Promise((resolve, reject) => {
      const handleError = (error) => {
        server.removeListener("listening", handleListening);
        reject(error);
      };

      const handleListening = () => {
        server.removeListener("error", handleError);
        resolve();
      };

      server.once("error", handleError);
      server.once("listening", handleListening);

      server.listen(env.PORT);
    });

    console.log(`Server running on port ${env.PORT}`);
    console.log("Socket.IO initialized successfully");

    // Check price alerts every 2 hours to reduce API usage.
    alertMonitoringTask = cron.schedule("0 */2 * * *", async () => {
      if (monitoringPromise || shutdownPromise) {
        return;
      }

      monitoringPromise = checkPriceAlerts()
        .then((result) => {
          console.log("Price alert monitoring completed:", result);
        })
        .catch((error) => {
          console.error("Price alert monitoring failed:", error.message);
        })
        .finally(() => {
          monitoringPromise = null;
        });

      await monitoringPromise;
    });

    console.log("Price alert monitoring scheduled every 2 hours");

    return server;
  } catch (error) {
    console.error("Server startup failed:", error.message);

    await cleanupStartupResources();

    throw error;
  }
};

const performShutdown = async (signal) => {
  console.log(`${signal} received. Shutting down...`);

  try {
    if (alertMonitoringTask) {
      alertMonitoringTask.stop();
      alertMonitoringTask = null;
    }

    // Wait for an active alert-monitoring cycle to finish.
    if (monitoringPromise) {
      await monitoringPromise;
    }

    // Close Socket.IO and its underlying HTTP server.
    if (io) {
      await closeSocketServer();
    }

    // Close HTTP server if it is still listening.
    await closeHttpServer();

    server = null;

    await mongoose.disconnect();

    console.log("MongoDB disconnected successfully");
    console.log("Server shutdown completed");

    process.exitCode = 0;
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exitCode = 1;

    throw error;
  }
};

const shutdown = (signal) => {
  if (!shutdownPromise) {
    shutdownPromise = performShutdown(signal);
  }

  return shutdownPromise;
};

if (require.main === module) {
  process.on("SIGINT", () => {
    shutdown("SIGINT").catch(() => {});
  });

  process.on("SIGTERM", () => {
    shutdown("SIGTERM").catch(() => {});
  });

  startServer().catch(() => {
    process.exitCode = 1;
  });
}

module.exports = {
  startServer,
  shutdown,
};
