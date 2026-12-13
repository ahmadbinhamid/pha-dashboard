// services/websocket.service.js

const Redis = require("ioredis");
const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");
const { Emitter } = require("@socket.io/redis-emitter");
const { logger } = require("../loaders/logging");
const { verifyJwt } = require("../utils/auth/jwt");
const { buildRedisOptions } = require("../utils/redisOptions");

let io = null;
// Workers have no socket server; they publish through Redis instead.
let emitter = null;
const redisClients = [];
// Feature modules (e.g. chat) attach their own per-socket handlers.
const connectionHandlers = [];

/** A Redis client whose errors are logged, never thrown as unhandled. */
function redisClient(role) {
  const client = new Redis(buildRedisOptions());
  client.on("error", (err) => logger.warn({ message: `WebSocket Redis ${role} error`, err: err.message }));
  redisClients.push(client);
  return client;
}

function initialize(httpServer) {
  const pubClient = redisClient("pub");
  io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    // Shares rooms across API instances and receives worker emits.
    adapter: createAdapter(pubClient, redisClient("sub")),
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
      const decoded = verifyJwt(token);
      // One-step tokens (chat visitors, resets) are never a staff identity.
      socket.user = decoded.purpose ? null : decoded;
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

    for (const handler of connectionHandlers) handler(socket);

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

/** Runs `handler(socket)` for every new connection, before any events. */
function onConnection(handler) {
  connectionHandlers.push(handler);
}

function emitToRoom(room, event, payload) {
  const target = io ?? emitter;
  if (target) target.to(room).emit(event, payload);
}

/** Sockets in a room across every API instance; 0 when no server runs. */
async function roomSize(room) {
  if (!io) return 0;
  return (await io.in(room).fetchSockets()).length;
}

/** For worker processes: emits reach API sockets via the Redis adapter. */
function initializeEmitter() {
  if (!emitter) emitter = new Emitter(redisClient("emitter"));
  return emitter;
}

// No-ops when neither a socket server nor an emitter is up (e.g. tests).
function emitToUsers(userIds, event, payload) {
  const target = io ?? emitter;
  if (!target) return;
  for (const userId of userIds) {
    target.to(`user:${userId}`).emit(event, payload);
  }
}

function closeRedis() {
  return Promise.all(redisClients.splice(0).map((c) => c.quit().catch(() => c.disconnect())));
}

// io.close also closes the HTTP server it is attached to.
async function close() {
  if (io) await new Promise((resolve) => io.close(() => resolve()));
  await closeRedis();
}

module.exports = { initialize, initializeEmitter, onConnection, emitToUsers, emitToRoom, roomSize, close };
