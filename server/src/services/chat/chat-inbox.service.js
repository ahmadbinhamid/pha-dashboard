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
const { AUTHOR_FIELDS, appendMessages, toMessage, listMessages, toSummary, broadcastSummary } = require("./chat-message.service");
const { escapeRegex } = require("../../utils/regex");
const { httpError } = require("../../utils/http/httpError");
const {
  CONVERSATION_STATUS,
  CLOSE_REASON,
  MESSAGE_SENDER,
  BOT_STEP,
  CHAT_SYSTEM_LINE,
} = require("../../constants/chat.constants");

const VIEW_PERMISSION = "messages.view";
// Inbox filter values beyond the stored statuses.
const STATUS_FILTER = Object.freeze({ ACTIVE: "active", ALL: "all", INACTIVE: "inactive" });
const ACTIVE_STATUSES = [CONVERSATION_STATUS.OPEN, CONVERSATION_STATUS.PENDING];
// Message-body search looks at this many matching threads at most.
const BODY_SEARCH_CAP = 500;

const fullName = (u) => `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim();

async function findOwned(tenantId, id) {
  if (!mongoose.isValidObjectId(id)) throw httpError("Conversation not found", 404);
  const conv = await Conversation.findOne({ _id: id, tenant_id: tenantId }).lean();
  if (!conv) throw httpError("Conversation not found", 404);
  return conv;
}

function statusFilter(status) {
  if (!status || status === STATUS_FILTER.ACTIVE) return { status: { $in: ACTIVE_STATUSES } };
  if (status === STATUS_FILTER.ALL) return {};
  if (status === STATUS_FILTER.INACTIVE) return { status: CONVERSATION_STATUS.CLOSED, close_reason: CLOSE_REASON.INACTIVE };
  return { status };
}

/** Threads whose customer or any line matches `search`, this tenant only. */
async function searchFilter(tenantId, search) {
  const re = new RegExp(escapeRegex(search.trim()), "i");
  const byBody = await ChatMessage.distinct("conversation_id", { tenant_id: tenantId, body: re }).then((ids) =>
    ids.slice(0, BODY_SEARCH_CAP),
  );
  return { $or: [{ "customer.name": re }, { "customer.email": re }, { "customer.phone": re }, { _id: { $in: byBody } }] };
}

async function listConversations(tenantId, userId, { status, assigned, search, skip = 0, limit = 30 } = {}) {
  const filter = { tenant_id: tenantId, ...statusFilter(status) };
  if (assigned === "me") filter.assigned_to = userId;
  else if (assigned === "unassigned") filter.assigned_to = null;
  if (search?.trim()) Object.assign(filter, await searchFilter(tenantId, search));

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

async function getConversation(tenantId, id) {
  const conv = await findOwned(tenantId, id);
  const populated = await Conversation.findById(conv._id).populate("assigned_to", AUTHOR_FIELDS).lean();
  return { conversation: toSummary(populated), messages: await listMessages(conv._id) };
}

// Shared stock with no typed text still needs a readable line.
const linksBody = (links) =>
  links.length === 1 ? `View vehicle: ${links[0].title}` : `View vehicles: ${links.map((l) => l.title).join(", ")}`;

/** Staff reply: takes the thread off the greeter and claims it if unowned. */
async function postStaffMessage(tenantId, id, user, { body = "", product_ids: productIds = [] }) {
  const conv = await findOwned(tenantId, id);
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
  const author = { first_name: user.first_name, last_name: user.last_name };
  const line = { sender: MESSAGE_SENDER.STAFF, user_id: user._id, author, body: text, ...(links.length && { links }) };
  const { conversation, messages } = await appendMessages(conv, [line], { patch });
  const settings = await chatSettings.getChatSettings(tenantId);
  await chatAlerts.emailCustomerIfAway(conversation, text, user.first_name || "Our team", settings);
  return { conversation: toSummary(conversation), message: toMessage(messages[0]) };
}

async function assertAssignable(tenantId, userId) {
  if (!(await membershipService.hasPermission(userId, tenantId, VIEW_PERMISSION))) {
    throw httpError("That teammate can't see Messages", 400);
  }
}

/** Status and owner changes; closing leaves a note the customer sees. */
async function updateConversation(tenantId, id, { status, assigned_to }, actor) {
  const conv = await findOwned(tenantId, id);
  const patch = {};
  const lines = [];
  if (assigned_to !== undefined && String(assigned_to) !== String(conv.assigned_to)) {
    if (assigned_to) await assertAssignable(tenantId, assigned_to);
    patch.assigned_to = assigned_to || null;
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
  if (!Object.keys(patch).length) return getConversation(tenantId, id);

  await appendMessages(conv, lines, { patch });
  if (patch.assigned_to && String(patch.assigned_to) !== String(actor._id)) {
    await chatAlerts.announceAssignment({ ...conv, ...patch }, patch.assigned_to, fullName(actor) || "A teammate");
  }
  return getConversation(tenantId, id);
}

/** Clears the shared unread count, and this reader's own alerts for it. */
async function markReadByStaff(tenantId, id, userId) {
  const conv = await findOwned(tenantId, id);
  await notificationService.markChatRead(tenantId, userId, conv._id);
  if (conv.unread_by_staff) {
    await Conversation.updateOne({ _id: conv._id }, { $set: { unread_by_staff: 0 } });
    await broadcastSummary(conv._id);
  }
  return { ok: true };
}

/** Threads with unread customer lines, for the nav badge. */
async function unreadCount(tenantId) {
  const count = await Conversation.countDocuments({
    tenant_id: tenantId,
    status: { $in: ACTIVE_STATUSES },
    unread_by_staff: { $gt: 0 },
  });
  return { count };
}

/** Teammates a thread can be assigned to. */
async function listAssignees(tenantId) {
  const users = await membershipService.listUsersWithPermission(tenantId, VIEW_PERMISSION);
  return users.map((u) => ({ _id: u._id, name: fullName(u) || u.email, email: u.email }));
}

module.exports = {
  STATUS_FILTER,
  listConversations,
  getConversation,
  postStaffMessage,
  updateConversation,
  markReadByStaff,
  unreadCount,
  listAssignees,
};
