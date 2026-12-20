// services/chat/chat-message.service.js
// Writes chat lines, keeps the thread summary current, and broadcasts both.

const Conversation = require("../../models/Conversation");
const ChatMessage = require("../../models/ChatMessage");
const websocketService = require("../websocket.service");
const { ownerId, ownerRoom, staffRooms } = require("./chat-access.service");
const { MESSAGE_SENDER, CHAT_LIMITS, CHAT_ROOM, CHAT_EVENT } = require("../../constants/chat.constants");

const AUTHOR_FIELDS = "first_name last_name";

const preview = (body) => {
  const flat = String(body).replace(/\s+/g, " ").trim();
  return flat.length > CHAT_LIMITS.PREVIEW_LENGTH ? `${flat.slice(0, CHAT_LIMITS.PREVIEW_LENGTH - 1)}…` : flat;
};

const authorName = (user) => (user ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() : null);

/** One message as both sides see it; visitors get the staff first name only. */
function toMessage(doc, { forVisitor = false } = {}) {
  const user = doc.author ?? null;
  return {
    _id: doc._id,
    conversation_id: doc.conversation_id,
    sender: doc.sender,
    body: doc.body,
    options: doc.options ?? [],
    prompt: doc.prompt ?? null,
    links: doc.links ?? [],
    author_name: user ? (forVisitor ? user.first_name : authorName(user)) : null,
    ...(doc.sender === MESSAGE_SENDER.NOTE && { note_for: authorName(doc.note_for) }),
    created_at: doc.created_at,
  };
}

/** The inbox row for a thread; assigned_to populated when it was loaded so. */
function toSummary(conv) {
  return {
    _id: conv._id,
    status: conv.status,
    bot_step: conv.bot_step,
    topic: conv.topic,
    customer: conv.customer,
    assigned_to: conv.assigned_to ?? null,
    page_url: conv.page_url,
    last_message_at: conv.last_message_at,
    last_message_preview: conv.last_message_preview,
    last_sender: conv.last_sender,
    unread_by_staff: conv.unread_by_staff,
    closed_at: conv.closed_at,
    close_reason: conv.close_reason ?? null,
    created_at: conv.created_at,
  };
}

/** The visitor's own view of their thread: no staff-only fields. */
const toVisitorThread = (conv) => ({
  _id: conv._id,
  status: conv.status,
  bot_step: conv.bot_step,
  close_reason: conv.close_reason ?? null,
  customer: conv.customer,
  unread_by_visitor: conv.unread_by_visitor,
});

/** Pushes the thread's inbox row to the staff who may see it. */
async function broadcastSummary(conversationId) {
  const conv = await Conversation.findById(conversationId).lean();
  if (!conv) return null;
  // Before populating: a deleted owner populates to null, i.e. unassigned.
  const rooms = staffRooms(conv);
  await Conversation.populate(conv, { path: "assigned_to", select: AUTHOR_FIELDS, options: { lean: true } });
  websocketService.emitToRoom(rooms, CHAT_EVENT.CONVERSATION, toSummary(conv));
  websocketService.emitToRoom(CHAT_ROOM.conversation(conv._id), CHAT_EVENT.CONVERSATION, toVisitorThread(conv));
  return conv;
}

const isNote = (line) => line.sender === MESSAGE_SENDER.NOTE;

const isConversational = (sender) => sender === MESSAGE_SENDER.VISITOR || sender === MESSAGE_SENDER.STAFF;

/** Unread counters: staff miss visitor lines, visitors miss staff lines. */
const unreadInc = (sender) =>
  sender === MESSAGE_SENDER.VISITOR ? { unread_by_staff: 1 } : sender === MESSAGE_SENDER.STAFF ? { unread_by_visitor: 1 } : {};

/** Tells whoever could see a chat before it changed hands to refetch. */
function announceMove(conv, patch) {
  if (patch.assigned_to === undefined || ownerId(conv) === ownerId(patch)) return;
  websocketService.emitToRoom(ownerRoom(conv.tenant_id, ownerId(conv)), CHAT_EVENT.MOVED, { conversation_id: conv._id });
}

/** Saves lines in order, updates the thread, and emits to both rooms. */
async function appendMessages(conv, lines, { patch = {} } = {}) {
  if (!lines.length && !Object.keys(patch).length) return { conversation: conv, messages: [] };
  // Spaced 1ms apart so created_at order matches insert order.
  const base = Date.now();
  const docs = await ChatMessage.insertMany(
    lines.map((line, i) => ({
      tenant_id: conv.tenant_id,
      conversation_id: conv._id,
      created_at: new Date(base + i),
      ...line,
    })),
  );
  // Notes stay out of the summary: the visitor and unread counts skip them.
  const last = lines.findLast((l) => !isNote(l));
  const $inc = lines.reduce((acc, l) => {
    for (const [k, v] of Object.entries(unreadInc(l.sender))) acc[k] = (acc[k] ?? 0) + v;
    return acc;
  }, {});
  const $set = { ...patch };
  if (last) Object.assign($set, { last_message_at: new Date(base + lines.length - 1), last_message_preview: preview(last.body), last_sender: last.sender });
  // Greeter and system lines don't hold a thread open.
  if (lines.some((l) => isConversational(l.sender))) $set.last_activity_at = new Date(base + lines.length - 1);
  if (Object.keys($set).length) {
    await Conversation.updateOne({ _id: conv._id }, { $set, ...(Object.keys($inc).length ? { $inc } : {}) });
  }

  const rooms = staffRooms({ ...conv, ...patch });
  const messages = docs.map((d) => d.toObject());
  for (const m of messages) {
    if (!isNote(m)) {
      websocketService.emitToRoom(CHAT_ROOM.conversation(conv._id), CHAT_EVENT.MESSAGE, toMessage(m, { forVisitor: true }));
    }
    websocketService.emitToRoom(rooms, CHAT_EVENT.MESSAGE, toMessage(m));
  }
  announceMove(conv, patch);
  const conversation = await broadcastSummary(conv._id);
  return { conversation, messages };
}

/** The latest page of a thread, oldest first; visitors never get notes. */
async function listMessages(conversationId, { forVisitor = false } = {}) {
  const docs = await ChatMessage.find({
    conversation_id: conversationId,
    ...(forVisitor && { sender: { $ne: MESSAGE_SENDER.NOTE } }),
  })
    .sort({ created_at: -1 })
    .limit(CHAT_LIMITS.HISTORY_PAGE)
    .lean();
  return docs.reverse().map((d) => toMessage(d, { forVisitor }));
}

module.exports = {
  AUTHOR_FIELDS,
  preview,
  toMessage,
  toSummary,
  toVisitorThread,
  broadcastSummary,
  appendMessages,
  listMessages,
};
