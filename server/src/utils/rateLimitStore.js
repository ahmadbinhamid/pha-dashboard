// utils/rateLimitStore.js
// One Redis store per limiter, so every API instance shares the counts.

const Redis = require("ioredis");
const { RedisStore } = require("rate-limit-redis");
const { buildRedisOptions } = require("./redisOptions");
const { logger } = require("../loaders/logging");

let client = null;

function sharedClient() {
  if (client) return client;
  client = new Redis(buildRedisOptions());
  client.on("error", (err) => logger.warn({ message: "Rate limit Redis error", err: err.message }));
  return client;
}

/** A store whose keys are namespaced by limiter, so limits never collide. */
function redisStore(name) {
  return new RedisStore({
    prefix: `rl:${name}:`,
    sendCommand: (command, ...args) => sharedClient().call(command, ...args),
  });
}

async function closeRateLimitStore() {
  if (!client) return;
  await client.quit();
  client = null;
}

module.exports = { redisStore, closeRateLimitStore };
