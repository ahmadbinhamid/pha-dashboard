// server.js

const http = require("http");
const mongoose = require("mongoose");
const app = require("./app");
const config = require("./config");
const { connectMongo } = require("./loaders/mongoose");
const { logger } = require("./loaders/logging");
const webSocketService = require("./services/websocket.service");
const { registerChatSockets } = require("./services/chat/chat-socket");
const { closePlatformQueue } = require("./queues/platform.queue");
const { installGracefulShutdown } = require("./utils/gracefulShutdown");

// Stops new requests, lets in-flight ones finish, then closes Mongo.
async function closeServer(server) {
  const closed = webSocketService.close();
  server.closeIdleConnections();
  await closed;
  // Uploads queue image resizing, so the API holds this Redis connection.
  await closePlatformQueue();
  await mongoose.connection.close();
}

// `void`: the IIFE's try/catch exits on failure, so it never rejects.
void (async () => {
  try {
    await connectMongo();

    const server = http.createServer(app);

    webSocketService.initialize(server);
    registerChatSockets();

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
