// services/push.service.js
// Owns push devices: register, remove, queue alerts and deliver them.

const webpush = require("web-push");
const PushSubscription = require("../models/PushSubscription");
const config = require("../config");
const { enqueuePushes } = require("../queues/push.queue");
const { withDeadline } = require("../utils/withDeadline");
const { PUSH_LIMITS } = require("../constants/push.constants");
const { logger } = require("../loaders/logging");

// The push service says the device unsubscribed or never existed.
const GONE_STATUSES = new Set([404, 410]);

const isEnabled = () => Boolean(config.push.publicKey && config.push.privateKey);

/** What a browser needs before it can subscribe. */
function getPushConfig() {
  return { enabled: isEnabled(), public_key: isEnabled() ? config.push.publicKey : null };
}

/** Keyed by endpoint, so a shared browser moves to whoever signed in last. */
async function registerDevice(userId, { endpoint, keys }) {
  await PushSubscription.updateOne(
    { endpoint },
    { $set: { user_id: userId, keys, last_seen_at: new Date() } },
    { upsert: true },
  );
}

async function removeDevice(userId, endpoint) {
  await PushSubscription.deleteOne({ user_id: userId, endpoint });
}

/** A forced sign-out or lock must silence the account's devices too. */
async function removeUserDevices(userId) {
  await PushSubscription.deleteMany({ user_id: userId });
}

/** Queues alerts for every device these users have; never throws. */
async function queueAlerts(userIds, alerts) {
  if (!isEnabled() || !userIds.length) return;
  try {
    const deviceIds = await PushSubscription.distinct("_id", { user_id: { $in: userIds } });
    if (!deviceIds.length) return;
    await withDeadline(
      Promise.all(alerts.map((alert) => enqueuePushes(deviceIds, alert))),
      "Push queue unavailable: Redis not reachable",
    );
  } catch (err) {
    logger.warn({ message: "[push] could not queue alerts", err: err.message });
  }
}

const isRetryable = (status) => !status || status === 429 || status >= 500;

/** Sends one queued alert; throws only when a retry could help. */
async function processPushJob({ data: { subscriptionId, payload } }) {
  const device = await PushSubscription.findById(subscriptionId).select("endpoint keys").lean();
  if (!device) return { skipped: true };
  try {
    await webpush.sendNotification({ endpoint: device.endpoint, keys: device.keys }, JSON.stringify(payload), {
      vapidDetails: {
        subject: config.push.subject,
        publicKey: config.push.publicKey,
        privateKey: config.push.privateKey,
      },
      TTL: PUSH_LIMITS.TTL_SECONDS,
      timeout: PUSH_LIMITS.SEND_TIMEOUT_MS,
      urgency: "high",
    });
    return { sent: true };
  } catch (err) {
    if (GONE_STATUSES.has(err.statusCode)) {
      await PushSubscription.deleteOne({ _id: subscriptionId });
      return { removed: true };
    }
    if (isRetryable(err.statusCode)) throw err;
    logger.error({ message: "[push] alert rejected", status: err.statusCode, body: err.body });
    return { rejected: true };
  }
}

module.exports = { getPushConfig, registerDevice, removeDevice, removeUserDevices, queueAlerts, processPushJob };
