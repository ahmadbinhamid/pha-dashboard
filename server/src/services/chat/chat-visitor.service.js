// services/chat/chat-visitor.service.js
// The storefront side of a chat: start, resume, write and read a thread.

const Conversation = require("../../models/Conversation");
const chatSettings = require("./chat-settings.service");
const chatBot = require("./chat-bot.service");
const chatAlerts = require("./chat-alerts.service");
const { appendMessages, listMessages, toVisitorThread, broadcastSummary } = require("./chat-message.service");
const { getSeoSettings } = require("../seo/seo-settings.service");
const { signJwt, verifyJwt } = require("../../utils/auth/jwt");
const { httpError } = require("../../utils/http/httpError");
const {
  CONVERSATION_STATUS,
  MESSAGE_SENDER,
  BOT_STEP,
  CHAT_LIMITS,
  CHAT_TOKEN_PURPOSE,
  CHAT_SYSTEM_LINE,
} = require("../../constants/chat.constants");

const SESSION_LOST = "Your chat session has ended. Please start a new chat.";

/** Signed per thread; carries no user id, so it never authenticates staff. */
const issueToken = (tenantId, conversationId) =>
  signJwt({ tid: String(tenantId), cid: String(conversationId), purpose: CHAT_TOKEN_PURPOSE }, { expiresIn: CHAT_LIMITS.VISITOR_TOKEN_TTL });

/** The thread a visitor token grants, or null if not for this store. */
function readToken(token, tenantId) {
  if (!token) return null;
  try {
    const claims = verifyJwt(token);
    if (claims.purpose !== CHAT_TOKEN_PURPOSE) return null;
    if (tenantId && claims.tid !== String(tenantId)) return null;
    return { tenantId: claims.tid, conversationId: claims.cid };
  } catch {
    return null;
  }
}

/** The visitor's own thread in this store; 401 for a stale or foreign token. */
async function loadThread(tenantId, token) {
  const grant = readToken(token, tenantId);
  const conv = grant && (await Conversation.findOne({ _id: grant.conversationId, tenant_id: tenantId }).lean());
  if (!conv) throw httpError(SESSION_LOST, 401);
  return conv;
}

async function requireEnabled(tenantId) {
  const settings = await chatSettings.getChatSettings(tenantId);
  if (!settings.enabled) throw httpError("Chat isn't available for this store", 404);
  return settings;
}

/** Bot context: whether staff are around and what to say if not. */
async function botContext(tenantId, settings) {
  return { online: await chatSettings.isStaffAvailable(tenantId, settings), offlineMessage: settings.offline_message };
}

/** Opens a thread with the greeting and topic choices; returns its token. */
async function startConversation(tenantId, { page_url = "" } = {}) {
  const settings = await requireEnabled(tenantId);
  const { site_name: site } = await getSeoSettings(tenantId);
  const conv = await Conversation.create({ tenant_id: tenantId, page_url });
  const lines = chatBot.start({ greeting: settings.greeting.replaceAll("{site}", site || "our store") });
  await appendMessages(conv, lines.map((l) => ({ sender: MESSAGE_SENDER.BOT, ...l })));
  const token = issueToken(tenantId, conv._id);
  return { ...(await getVisitorThread(tenantId, token)), token };
}

async function getVisitorThread(tenantId, token) {
  const conv = await loadThread(tenantId, token);
  return { conversation: toVisitorThread(conv), messages: await listMessages(conv._id, { forVisitor: true }) };
}

/** Runs the greeter's next turn and alerts staff once it hands over. */
async function advanceBot(conv, input, settings) {
  const turn = chatBot.reply(conv, input, await botContext(conv.tenant_id, settings));
  const lines = turn.messages.map((l) => ({ sender: MESSAGE_SENDER.BOT, ...l }));
  const { conversation } = await appendMessages(conv, lines, { patch: turn.patch });
  if (turn.handoff) {
    await chatAlerts.announceToStaff(conversation);
    await chatAlerts.emailStoreIfUnattended(conversation, input.text);
  }
}

/** A visitor line; a topic pick may come with no text of its own. */
async function postVisitorMessage(tenantId, token, { body = "", topic = null }) {
  const settings = await requireEnabled(tenantId);
  const conv = await loadThread(tenantId, token);
  const text = body.trim();
  const shown = text || (topic ? chatBot.TOPIC_OPTIONS.find((o) => o.value === topic)?.label : "");
  if (!shown) throw httpError("Type a message first", 400);

  const reopened = conv.status === CONVERSATION_STATUS.CLOSED;
  // A reply from the customer puts the ball back in staff's court.
  const patch = conv.status === CONVERSATION_STATUS.BOT ? {} : { status: CONVERSATION_STATUS.OPEN, closed_at: null, close_reason: null };
  const { conversation } = await appendMessages(conv, [{ sender: MESSAGE_SENDER.VISITOR, body: shown }], { patch });

  if (conv.status === CONVERSATION_STATUS.BOT) await advanceBot(conversation, { text, topic }, settings);
  else await chatAlerts.announceMessage(conversation, { reopened });
  return getVisitorThread(tenantId, token);
}

/** "Reopen Chat": the same thread and history, back in staff's inbox. */
async function reopenConversation(tenantId, token) {
  await requireEnabled(tenantId);
  const conv = await loadThread(tenantId, token);
  if (conv.status !== CONVERSATION_STATUS.CLOSED) return getVisitorThread(tenantId, token);
  const patch = { status: CONVERSATION_STATUS.OPEN, bot_step: BOT_STEP.HANDOFF, closed_at: null, close_reason: null, last_activity_at: new Date() };
  const { conversation } = await appendMessages(conv, [{ sender: MESSAGE_SENDER.SYSTEM, body: CHAT_SYSTEM_LINE.REOPENED }], { patch });
  await chatAlerts.announceMessage(conversation, { reopened: true });
  return getVisitorThread(tenantId, token);
}

/** Saves contact details; during the greeter's contact step it moves on. */
async function updateVisitorContact(tenantId, token, { name, email, phone }) {
  const settings = await requireEnabled(tenantId);
  const conv = await loadThread(tenantId, token);
  const customer = {
    name: name ?? conv.customer.name,
    email: email ?? conv.customer.email,
    phone: phone ?? conv.customer.phone,
  };
  await Conversation.updateOne({ _id: conv._id }, { $set: { customer } });
  const updated = { ...conv, customer };
  if (conv.status === CONVERSATION_STATUS.BOT && conv.bot_step === BOT_STEP.CONTACT) {
    await advanceBot(updated, { text: "" }, settings);
  } else {
    await broadcastSummary(conv._id);
  }
  return getVisitorThread(tenantId, token);
}

async function markReadByVisitor(tenantId, token) {
  const conv = await loadThread(tenantId, token);
  await Conversation.updateOne({ _id: conv._id }, { $set: { unread_by_visitor: 0 } });
  return { ok: true };
}

module.exports = {
  readToken,
  startConversation,
  getVisitorThread,
  postVisitorMessage,
  reopenConversation,
  updateVisitorContact,
  markReadByVisitor,
};
