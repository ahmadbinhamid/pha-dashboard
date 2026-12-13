// services/chat/chat-socket.js
// Socket rooms for chat: visitors join their thread, staff their inbox.

const mongoose = require("mongoose");
const Conversation = require("../../models/Conversation");
const membershipService = require("../membership.service");
const websocketService = require("../websocket.service");
const { readToken } = require("./chat-visitor.service");
const { logger } = require("../../loaders/logging");
const { CHAT_ROOM, CHAT_EVENT, MESSAGE_SENDER } = require("../../constants/chat.constants");

const VIEW_PERMISSION = "messages.view";

const ack = (cb, payload) => (typeof cb === "function" ? cb(payload) : undefined);

/** A visitor socket joins only the thread its token was issued for. */
async function joinVisitor(socket, token) {
  const grant = readToken(token);
  if (!grant || !mongoose.isValidObjectId(grant.conversationId)) return;
  const exists = await Conversation.exists({ _id: grant.conversationId, tenant_id: grant.tenantId });
  if (!exists) return;
  socket.data.chat = grant;
  await socket.join(CHAT_ROOM.conversation(grant.conversationId));
}

/** Staff pick a tenant to watch; one at a time, re-checked each time. */
async function subscribeStaff(socket, tenantId) {
  if (!socket.user?.sub || !mongoose.isValidObjectId(tenantId)) return false;
  if (!(await membershipService.hasPermission(socket.user.sub, tenantId, VIEW_PERMISSION))) return false;
  if (socket.data.staffTenant) await socket.leave(CHAT_ROOM.staff(socket.data.staffTenant));
  socket.data.staffTenant = String(tenantId);
  await socket.join(CHAT_ROOM.staff(tenantId));
  return true;
}

/** Relays "is typing" to the other side, never across tenants. */
async function relayTyping(socket, { conversation_id: conversationId, typing } = {}) {
  const flag = Boolean(typing);
  const visitor = socket.data.chat;
  if (visitor) {
    const payload = { conversation_id: visitor.conversationId, sender: MESSAGE_SENDER.VISITOR, typing: flag };
    websocketService.emitToRoom(CHAT_ROOM.staff(visitor.tenantId), CHAT_EVENT.TYPING, payload);
    return;
  }
  const tenantId = socket.data.staffTenant;
  if (!tenantId || !mongoose.isValidObjectId(conversationId)) return;
  if (!(await Conversation.exists({ _id: conversationId, tenant_id: tenantId }))) return;
  const payload = { conversation_id: conversationId, sender: MESSAGE_SENDER.STAFF, typing: flag };
  websocketService.emitToRoom(CHAT_ROOM.conversation(conversationId), CHAT_EVENT.TYPING, payload);
}

const guard = (label, fn) => (...args) =>
  Promise.resolve(fn(...args)).catch((err) => logger.warn({ message: `Chat socket ${label} failed`, err: err.message }));

/** Per-connection wiring, registered once with the websocket service. */
function handleConnection(socket) {
  const chatToken = socket.handshake.auth?.chatToken;
  if (chatToken) void guard("join", joinVisitor)(socket, chatToken);

  socket.on(
    CHAT_EVENT.SUBSCRIBE,
    guard("subscribe", async (body, cb) => ack(cb, { ok: await subscribeStaff(socket, body?.tenantId) })),
  );
  socket.on(CHAT_EVENT.TYPING, guard("typing", (body) => relayTyping(socket, body)));
}

function registerChatSockets() {
  websocketService.onConnection(handleConnection);
}

module.exports = { registerChatSockets };
