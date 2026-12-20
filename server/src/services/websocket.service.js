// services/websocket.service.js
// The Socket.IO server, its Redis fan-out, and per-account disconnects.

const Redis = require("ioredis");
const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");
const { Emitter } = require("@socket.io/redis-emitter");
const { logger } = require("../loaders/logging");
const { corsOrigin } = require("../utils/http/corsOrigin");
const { buildRedisOptions } = require("../utils/redisOptions");

let io = null;
// Workers have no socket server; they publish through Redis instead.
let emitter = null;
const redisClients = [];
// Feature modules (e.g. chat) attach their own per-socket handlers.
const connectionHandlers = [];

// Longest delay setTimeout accepts; a later expiry just isn't timed.
const MAX_TIMER_MS = 2 ** 31 - 1;
const accountRoom = (userId) => `account:${userId}`;

/** A Redis client whose errors are logged, never thrown as unhandled. */
function redisClient(role) {
  const client = new Redis(buildRedisOptions());
  client.on("error", (err) => logger.warn({ message: `WebSocket Redis ${role} error`, err: err.message }));
  redisClients.push(client);
  return client;
}

// A socket outlives its handshake, so it is closed when its token expires.
async function trackAccount(socket) {
  const { sub, exp } = socket.user;
  await socket.join(accountRoom(sub));
  const remaining = exp * 1000 - Date.now();
  if (!(remaining <= MAX_TIMER_MS)) return;
  const timer = setTimeout(() => socket.disconnect(true), remaining);
  timer.unref();
  socket.on("disconnect", () => clearTimeout(timer));
}

/** `identify(token)` gives the staff claims for a token, or null. */
function initialize(httpServer, { identify }) {
  const pubClient = redisClient("pub");
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ["GET", "POST"],
    },
    // Shares rooms across API instances and receives worker emits.
    adapter: createAdapter(pubClient, redisClient("sub")),
  });

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace("Bearer ", "");

    // Anonymous sockets are allowed; staff rooms refuse them.
    identify(token).then(
      (claims) => {
        socket.user = claims;
        next();
      },
      (err) => {
        logger.warn({ message: "WebSocket identity check failed", err: err.message });
        socket.user = null;
        next();
      },
    );
  });

  io.on("connection", (socket) => {
    logger.info({
      message: "WebSocket connected",
      socketId: socket.id,
      userId: socket.user?.sub ?? "anonymous",
    });

    if (socket.user) void trackAccount(socket);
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

// `room` may be a list; a no-op when no server or emitter is up (tests).
function emitToRoom(room, event, payload) {
  const target = io ?? emitter;
  if (target) target.to(room).emit(event, payload);
}

/** Drops a user's live sockets; they rejoin only what they may still see. */
function disconnectUser(userId) {
  const target = io ?? emitter;
  if (target) target.in(accountRoom(userId)).disconnectSockets(true);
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

function closeRedis() {
  return Promise.all(redisClients.splice(0).map((c) => c.quit().catch(() => c.disconnect())));
}

// io.close also closes the HTTP server it is attached to.
async function close() {
  if (io) await new Promise((resolve) => io.close(() => resolve()));
  await closeRedis();
}

module.exports = { initialize, initializeEmitter, onConnection, emitToRoom, disconnectUser, roomSize, close };
