// services/chat/chat-inbox.service.js
// The staff side of chat: list, read, reply, assign and close threads.

const mongoose = require("mongoose");
const Conversation = require("../../models/Conversation");
const ChatMessage = require("../../models/ChatMessage");
const membershipService = require("../membership.service");
const notificationService = require("../notification.service");
const chatSettings = require("./chat-settings.service");
const chatAlerts = require("./chat-alerts.service");
const chatStock = require("./chat-stock.service");
const { CHAT_PERMISSION, visibleFilter, assertCanSee } = require("./chat-access.service");
const { AUTHOR_FIELDS, appendMessages, toMessage, listMessages, toSummary, broadcastSummary } = require("./chat-message.service");
const { escapeRegex } = require("../../utils/regex");
const { httpError } = require("../../utils/http/httpError");
const {
  CONVERSATION_STATUS,
  CLOSE_REASON,
  MESSAGE_SENDER,
  BOT_STEP,
  CHAT_LIMITS,
  CHAT_SYSTEM_LINE,
} = require("../../constants/chat.constants");

// Inbox filter values beyond the stored statuses.
const STATUS_FILTER = Object.freeze({ ACTIVE: "active", ALL: "all", INACTIVE: "inactive", MANUAL: "manual" });
const ACTIVE_STATUSES = [CONVERSATION_STATUS.OPEN, CONVERSATION_STATUS.PENDING];
// Message-body search looks at this many matching threads at most.
const BODY_SEARCH_CAP = 500;

const fullName = (u) => `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim();

/** The store's thread, if this teammate may see it. */
async function findVisible(tenantId, id, viewer) {
  if (!mongoose.isValidObjectId(id)) throw httpError("Conversation not found", 404);
  const conv = await Conversation.findOne({ _id: id, tenant_id: tenantId }).lean();
  if (!conv) throw httpError("Conversation not found", 404);
  assertCanSee(conv, viewer);
  return conv;
}

function statusFilter(status) {
  if (!status || status === STATUS_FILTER.ACTIVE) return { status: { $in: ACTIVE_STATUSES } };
  if (status === STATUS_FILTER.ALL) return {};
  if (status === STATUS_FILTER.INACTIVE) return { status: CONVERSATION_STATUS.CLOSED, close_reason: CLOSE_REASON.INACTIVE };
  // Threads closed before reasons were stored count as closed by hand.
  if (status === STATUS_FILTER.MANUAL) return { status: CONVERSATION_STATUS.CLOSED, close_reason: { $ne: CLOSE_REASON.INACTIVE } };
  return { status };
}

/** "me", "unassigned" or one teammate's id. */
function assignedFilter(assigned, userId) {
  if (!assigned) return {};
  if (assigned === "unassigned") return { assigned_to: null };
  return { assigned_to: assigned === "me" ? userId : assigned };
}

/** Instants, so the browser decides where the staff member's day starts. */
function closedFilter(from, to) {
  if (!from && !to) return {};
  return { closed_at: { ...(from && { $gte: from }), ...(to && { $lt: to }) } };
}

/** Threads whose customer or any line matches `search`, this tenant only. */
async function searchFilter(tenantId, search) {
  const re = new RegExp(escapeRegex(search.trim()), "i");
  const byBody = await ChatMessage.distinct("conversation_id", { tenant_id: tenantId, body: re }).then((ids) =>
    ids.slice(0, BODY_SEARCH_CAP),
  );
  return { $or: [{ "customer.name": re }, { "customer.email": re }, { "customer.phone": re }, { _id: { $in: byBody } }] };
}

async function listConversations(tenantId, viewer, { status, assigned, search, from, to, skip = 0, limit = 30 } = {}) {
  const filter = {
    tenant_id: tenantId,
    ...statusFilter(status),
    ...closedFilter(from, to),
    // ANDed, so asking for a teammate's chats can't widen what is visible.
    $and: [visibleFilter(viewer), assignedFilter(assigned, viewer.user._id)],
    ...(search?.trim() && (await searchFilter(tenantId, search))),
  };

  const [items, total] = await Promise.all([
    Conversation.find(filter)
      .sort({ last_message_at: -1 })
      .skip(skip)
      .limit(limit)
      .populate("assigned_to", AUTHOR_FIELDS)
      .lean(),
    Conversation.countDocuments(filter),
  ]);
  return { items: items.map(toSummary), total };
}

async function loadThread(id) {
  const [conv, messages] = await Promise.all([
    Conversation.findById(id).populate("assigned_to", AUTHOR_FIELDS).lean(),
    listMessages(id),
  ]);
  return { conversation: toSummary(conv), messages };
}

async function getConversation(tenantId, id, viewer) {
  return loadThread((await findVisible(tenantId, id, viewer))._id);
}

/** The same customer's other chats, matched on email or phone, newest first. */
async function listPreviousConversations(tenantId, id, viewer) {
  const conv = await findVisible(tenantId, id, viewer);
  const { email, phone } = conv.customer ?? {};
  const sameCustomer = [email && { "customer.email": email }, phone && { "customer.phone": phone }].filter(Boolean);
  if (!sameCustomer.length) return [];
  const items = await Conversation.find({
    tenant_id: tenantId,
    _id: { $ne: conv._id },
    $or: sameCustomer,
    ...visibleFilter(viewer),
  })
    .sort({ last_message_at: -1 })
    .limit(CHAT_LIMITS.PREVIOUS_MAX)
    .populate("assigned_to", AUTHOR_FIELDS)
    .lean();
  return items.map(toSummary);
}

// Shared stock with no typed text still needs a readable line.
const linksBody = (links) =>
  links.length === 1 ? `View vehicle: ${links[0].title}` : `View vehicles: ${links.map((l) => l.title).join(", ")}`;

const staffLine = (sender, user, body) => ({
  sender,
  user_id: user._id,
  author: { first_name: user.first_name, last_name: user.last_name },
  body,
});

/** Staff reply: takes the thread off the greeter and claims it if unowned. */
async function postStaffMessage(tenantId, id, viewer, { body = "", product_ids: productIds = [] }) {
  const { user } = viewer;
  const conv = await findVisible(tenantId, id, viewer);
  const links = await chatStock.resolveStockLinks(tenantId, productIds);
  const text = body.trim() || (links.length ? linksBody(links) : "");
  if (!text) throw httpError("Type a message first", 400);
  const patch = {
    status: CONVERSATION_STATUS.PENDING,
    bot_step: BOT_STEP.HANDOFF,
    closed_at: null,
    close_reason: null,
    ...(conv.assigned_to ? {} : { assigned_to: user._id }),
  };
  const line = { ...staffLine(MESSAGE_SENDER.STAFF, user, text), ...(links.length && { links }) };
  const { conversation, messages } = await appendMessages(conv, [line], { patch });
  const settings = await chatSettings.getChatSettings(tenantId);
  await chatAlerts.emailCustomerIfAway(conversation, text, user.first_name || "Our team", settings);
  return { conversation: toSummary(conversation), message: toMessage(messages[0]) };
}

/** A line only the team sees; the customer is never sent it. */
async function addNote(tenantId, id, viewer, { body }) {
  const { user } = viewer;
  const conv = await findVisible(tenantId, id, viewer);
  const { messages } = await appendMessages(conv, [staffLine(MESSAGE_SENDER.NOTE, user, body)]);
  await chatAlerts.announceNote(conv, user, fullName(user) || "A teammate", body);
  return { message: toMessage(messages[0]) };
}

async function findAssignee(tenantId, userId) {
  const users = await membershipService.listUsersWithPermission(tenantId, CHAT_PERMISSION.VIEW);
  const assignee = users.find((u) => String(u._id) === String(userId));
  if (!assignee) throw httpError("That teammate can't see Messages", 400);
  return assignee;
}

/** Status and owner changes; a handover can carry a note for the new owner. */
async function updateConversation(tenantId, id, { status, assigned_to, note }, viewer) {
  const { user: actor } = viewer;
  const conv = await findVisible(tenantId, id, viewer);
  const patch = {};
  const lines = [];
  const reassigned = assigned_to !== undefined && String(assigned_to) !== String(conv.assigned_to);
  const assignee = assigned_to && (reassigned || note) ? await findAssignee(tenantId, assigned_to) : null;
  if (reassigned) patch.assigned_to = assignee?._id ?? null;
  if (assignee && note) {
    const noteFor = { first_name: assignee.first_name, last_name: assignee.last_name };
    lines.push({ ...staffLine(MESSAGE_SENDER.NOTE, actor, note), note_for: noteFor });
  }
  if (status && status !== conv.status) {
    patch.status = status;
    patch.closed_at = status === CONVERSATION_STATUS.CLOSED ? new Date() : null;
    patch.close_reason = status === CONVERSATION_STATUS.CLOSED ? CLOSE_REASON.MANUAL : null;
    if (status !== CONVERSATION_STATUS.BOT) patch.bot_step = BOT_STEP.HANDOFF;
    if (status === CONVERSATION_STATUS.CLOSED) {
      lines.push({ sender: MESSAGE_SENDER.SYSTEM, body: CHAT_SYSTEM_LINE.CLOSED });
    }
  }
  await appendMessages(conv, lines, { patch });
  if (assignee && String(assignee._id) !== String(actor._id)) {
    await chatAlerts.announceAssignment({ ...conv, ...patch }, assignee._id, fullName(actor) || "A teammate", note);
  }
  // Unchecked: handing a chat on may end the actor's own access to it.
  return loadThread(conv._id);
}

/** Clears the shared unread count, and this reader's own alerts for it. */
async function markReadByStaff(tenantId, id, viewer) {
  const conv = await findVisible(tenantId, id, viewer);
  await notificationService.markChatRead(tenantId, viewer.user._id, conv._id);
  if (conv.unread_by_staff) {
    await Conversation.updateOne({ _id: conv._id }, { $set: { unread_by_staff: 0 } });
    await broadcastSummary(conv._id);
  }
  return { ok: true };
}

/** Threads with unread customer lines, for the nav badge. */
async function unreadCount(tenantId, viewer) {
  const count = await Conversation.countDocuments({
    tenant_id: tenantId,
    status: { $in: ACTIVE_STATUSES },
    unread_by_staff: { $gt: 0 },
    ...visibleFilter(viewer),
  });
  return { count };
}

/** Teammates a thread can be assigned to. */
async function listAssignees(tenantId) {
  const users = await membershipService.listUsersWithPermission(tenantId, CHAT_PERMISSION.VIEW);
  return users.map((u) => ({ _id: u._id, name: fullName(u) || u.email, email: u.email }));
}

module.exports = {
  STATUS_FILTER,
  listConversations,
  getConversation,
  listPreviousConversations,
  postStaffMessage,
  addNote,
  updateConversation,
  markReadByStaff,
  unreadCount,
  listAssignees,
};
