// server.js

const http = require("http");
const mongoose = require("mongoose");
const app = require("./app");
const config = require("./config");
const { connectMongo } = require("./loaders/mongoose");
const { upgradeStoredPermissions } = require("./services/permission-upgrade.service");
const { seedMissingWarehouses } = require("./services/warehouse-seed.service");
const { logger } = require("./loaders/logging");
const webSocketService = require("./services/websocket.service");
const { identifySocket } = require("./services/socket-auth.service");
const { registerChatSockets } = require("./services/chat/chat-socket");
const { registerStaffSockets } = require("./services/realtime.service");
const { closePushQueue } = require("./queues/push.queue");
const { closePlatformQueue } = require("./queues/platform.queue");
const { closeRateLimitStore } = require("./utils/rateLimitStore");
const { installGracefulShutdown } = require("./utils/gracefulShutdown");

// Stops new requests, lets in-flight ones finish, then closes Mongo.
async function closeServer(server) {
  const closed = webSocketService.close();
  server.closeIdleConnections();
  await closed;
  // The API queues image resizing and push, so it holds these connections.
  await Promise.all([closePlatformQueue(), closePushQueue(), closeRateLimitStore()]);
  await mongoose.connection.close();
}

// `void`: the IIFE's try/catch exits on failure, so it never rejects.
void (async () => {
  try {
    await connectMongo();
    // Before listening, so no request meets a role that lost access.
    await upgradeStoredPermissions();
    await seedMissingWarehouses();

    const server = http.createServer(app);

    webSocketService.initialize(server, { identify: identifySocket });
    registerChatSockets();
    registerStaffSockets();

    server.listen(config.port, () => {
      logger.info({ message: `Server listening on port ${config.port}` });
    });

    // Without this, SIGTERM is ignored and every deploy waits for SIGKILL.
    installGracefulShutdown({
      name: "api",
      getQueues: () => [],
      closeConnections: () => closeServer(server),
    });
  } catch (err) {
    logger.error({ message: "Fatal startup error", err });
    process.exit(1);
  }
})();
