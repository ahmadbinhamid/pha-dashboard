// services/chat/chat-inactivity.service.js
// Closes chat threads that neither side has written in for the idle window.

const Conversation = require("../../models/Conversation");
const config = require("../../config");
const { appendMessages } = require("./chat-message.service");
const { inactiveTenantIds } = require("../tenant.service");
const { logger } = require("../../loaders/logging");
const { CONVERSATION_STATUS, CLOSE_REASON, MESSAGE_SENDER, CHAT_SYSTEM_LINE } = require("../../constants/chat.constants");

const CHUNK_SIZE = 200;
const HOUR_MS = 60 * 60 * 1000;

// Threads from before last_activity_at fall back to last_message_at.
const idleSince = (cutoff) => ({
  $or: [
    { last_activity_at: { $lt: cutoff } },
    { last_activity_at: { $exists: false }, last_message_at: { $lt: cutoff } },
  ],
});

const notClosed = { status: { $ne: CONVERSATION_STATUS.CLOSED } };

/** Closes one thread unless a line landed since it was read; true if closed. */
async function closeIfStillIdle(conv, cutoff, now) {
  const closed = await Conversation.findOneAndUpdate(
    { _id: conv._id, ...notClosed, ...idleSince(cutoff) },
    { $set: { status: CONVERSATION_STATUS.CLOSED, close_reason: CLOSE_REASON.INACTIVE, closed_at: now } },
    { returnDocument: "after" },
  ).lean();
  if (!closed) return false;
  await appendMessages(closed, [{ sender: MESSAGE_SENDER.SYSTEM, body: CHAT_SYSTEM_LINE.CLOSED_INACTIVE }]);
  return true;
}

async function closeChunk(chunk, cutoff, now, summary) {
  for (const conv of chunk) {
    try {
      if (await closeIfStillIdle(conv, cutoff, now)) summary.closed += 1;
    } catch (err) {
      summary.errors += 1;
      logger.error(`[chat.inactivity] failed to close ${conv._id}: ${err.message}`);
    }
  }
}

/** Cursor over idle open threads in active stores, closed in chunks. */
async function sweepInactiveConversations(now = new Date()) {
  if (!config.chat.inactivitySweepEnabled) return { closed: 0, skipped: true };
  const cutoff = new Date(now.getTime() - config.chat.inactivityHours * HOUR_MS);
  const inactive = await inactiveTenantIds();
  const cursor = Conversation.find({ ...notClosed, ...idleSince(cutoff), tenant_id: { $nin: inactive } })
    .select("_id")
    .lean()
    .cursor();

  const summary = { closed: 0, errors: 0 };
  let chunk = [];
  for await (const conv of cursor) {
    chunk.push(conv);
    if (chunk.length >= CHUNK_SIZE) {
      await closeChunk(chunk, cutoff, now, summary);
      chunk = [];
    }
  }
  if (chunk.length) await closeChunk(chunk, cutoff, now, summary);
  logger.info(`[chat.inactivity] sweep done: closed=${summary.closed} errors=${summary.errors}`);
  return summary;
}

module.exports = { sweepInactiveConversations };
