// services/websocket.service.js

const { Server } = require("socket.io");
const { logger } = require("../loaders/logging");
const { verifyJwt } = require("../utils/auth/jwt");

let io = null;

function initialize(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace("Bearer ", "");

    if (!token) {
      // Anonymous sockets are allowed; they just get no personal room.
      socket.user = null;
      return next();
    }

    try {
      socket.user = verifyJwt(token);
    } catch {
      socket.user = null;
    }

    return next();
  });

  io.on("connection", (socket) => {
    logger.info({
      message: "WebSocket connected",
      socketId: socket.id,
      userId: socket.user?.sub ?? "anonymous",
    });

    if (socket.user?.sub) {
      // Sync with the in-memory adapter; `void` marks a deliberate non-await.
      void socket.join(`user:${socket.user.sub}`);
    }

    socket.on("disconnect", (reason) => {
      logger.info({
        message: "WebSocket disconnected",
        socketId: socket.id,
        reason,
      });
    });
  });

  logger.info({ message: "WebSocket service initialized" });
  return io;
}

// No-ops when no socket server is up (e.g. tests).
function emitToUsers(userIds, event, payload) {
  if (!io) return;
  for (const userId of userIds) {
    io.to(`user:${userId}`).emit(event, payload);
  }
}

// io.close also closes the HTTP server it is attached to.
function close() {
  if (!io) return Promise.resolve();
  return new Promise((resolve) => io.close(() => resolve()));
}

module.exports = { initialize, emitToUsers, close };
