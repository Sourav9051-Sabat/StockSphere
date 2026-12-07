const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

let io;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: env.FRONTEND_URL,
      methods: ["GET", "POST"],
    },
  });

  // Authenticate every socket connection
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, env.JWT_SECRET);

      if (!decoded.id) {
        return next(new Error("Invalid authentication token"));
      }

      socket.userId = decoded.id;

      next();
    } catch (error) {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (socket) => {
    // Each user joins their own private room
    const userRoom = `user:${socket.userId}`;

    socket.join(userRoom);

    console.log(`User connected to Socket.IO: ${socket.userId}`);

    socket.on("disconnect", () => {
      console.log(`User disconnected from Socket.IO: ${socket.userId}`);
    });
  });

  return io;
};

// Send notification to a specific user
const sendUserNotification = (userId, notification) => {
  if (!io) {
    return false;
  }

  io.to(`user:${userId}`).emit("priceAlertTriggered", notification);

  return true;
};

module.exports = {
  initializeSocket,
  sendUserNotification,
};
