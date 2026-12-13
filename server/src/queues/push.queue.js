// src/queues/push.queue.js
// One job per device, so a retry never alerts devices that already got it.

const Queue = require("bull");
const { buildRedisOptions } = require("../utils/redisOptions");
const { logger } = require("../loaders/logging");
const { PUSH_JOB } = require("../constants/push.constants");

const redisOpts = buildRedisOptions();

// Lazy, as in email.queue.js: requiring must not open a Redis socket.
let _pushQueue = null;
function ensurePushQueue() {
  if (_pushQueue) return _pushQueue;
  _pushQueue = new Queue("push", { redis: redisOpts });
  _pushQueue.on("error", (err) => {
    if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND") return;
    logger.error("[pushQueue] unexpected error", { error: err.message, stack: err.stack });
  });
  return _pushQueue;
}

/** Queues `payload` for every subscription id in one Redis round trip. */
function enqueuePushes(subscriptionIds, payload) {
  const opts = {
    attempts: 4,
    backoff: { type: "exponential", delay: 2_000 },
    removeOnComplete: true,
    removeOnFail: true,
    timeout: 30_000,
  };
  return ensurePushQueue().addBulk(
    subscriptionIds.map((id) => ({ name: PUSH_JOB.SEND, data: { subscriptionId: String(id), payload }, opts })),
  );
}

/** Closes the queue only if this process opened it (API shutdown, tests). */
async function closePushQueue() {
  if (!_pushQueue) return;
  const queue = _pushQueue;
  _pushQueue = null;
  await queue.close();
}

module.exports = {
  get pushQueue() {
    return ensurePushQueue();
  },
  enqueuePushes,
  closePushQueue,
};
