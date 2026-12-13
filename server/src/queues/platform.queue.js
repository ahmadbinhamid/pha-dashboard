// src/queues/platform.queue.js
// Tenant purges and image resizing: platform worker, never in a request.

const Queue = require("bull");
const { buildRedisOptions } = require("../utils/redisOptions");
const { logger } = require("../loaders/logging");
const { PLATFORM_JOB } = require("../constants/platform.constants");

const redisOpts = buildRedisOptions();

// Lazy, as in email.queue.js: requiring must not open a Redis socket.
let _platformQueue = null;
function ensurePlatformQueue() {
  if (_platformQueue) return _platformQueue;
  _platformQueue = new Queue("platform", { redis: redisOpts });
  _platformQueue.on("error", (err) => {
    if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND") return;
    logger.error("[platformQueue] unexpected error", { error: err.message, stack: err.stack });
  });
  return _platformQueue;
}

// Fail fast if Redis is unreachable rather than hanging the request.
function withDeadline(promise) {
  const deadline = new Promise((_, rej) =>
    setTimeout(() => rej(new Error("Platform queue unavailable: Redis not reachable")), 4000),
  );
  return Promise.race([promise, deadline]);
}

/** jobId per tenant, so a double click queues one purge. */
async function enqueuePurgeTenant(data) {
  const opts = {
    jobId: `purge:${data.tenantId}`,
    attempts: 3,
    backoff: { type: "exponential", delay: 30_000 },
    removeOnComplete: true,
    removeOnFail: false,
  };
  return withDeadline(ensurePlatformQueue().add(PLATFORM_JOB.PURGE_TENANT, data, opts));
}

/** jobId per attachment: a re-enqueue while still queued is a no-op. */
async function enqueueImageVariants(attachmentId) {
  const opts = {
    jobId: `variants:${attachmentId}`,
    attempts: 3,
    backoff: { type: "exponential", delay: 5_000 },
    removeOnComplete: true,
    removeOnFail: false,
    timeout: 120_000,
  };
  return withDeadline(ensurePlatformQueue().add(PLATFORM_JOB.IMAGE_VARIANTS, { attachmentId }, opts));
}

/** Closes the queue only if this process opened it (API shutdown, tests). */
async function closePlatformQueue() {
  if (!_platformQueue) return;
  const queue = _platformQueue;
  _platformQueue = null;
  await queue.close();
}

module.exports = {
  get platformQueue() {
    return ensurePlatformQueue();
  },
  enqueuePurgeTenant,
  enqueueImageVariants,
  closePlatformQueue,
};
