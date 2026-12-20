// controllers/chat.controller.js

const chatSettings = require("../services/chat/chat-settings.service");
const chatVisitor = require("../services/chat/chat-visitor.service");
const chatInbox = require("../services/chat/chat-inbox.service");
const chatStock = require("../services/chat/chat-stock.service");
const membershipService = require("../services/membership.service");
const { handle, toPage } = require("../utils/http/handle");
const { httpError } = require("../utils/http/httpError");

const ASSIGN_PERMISSION = "messages.assign";
const SHARE_STOCK_PERMISSION = "messages.share_stock";

const visitorToken = (req) => req.header("X-Chat-Token");

// ── storefront ──

exports.publicConfig = handle((req) => chatSettings.getPublicChatConfig(req.tenantId));
exports.startConversation = handle((req) => chatVisitor.startConversation(req.tenantId, req.body), {
  message: "Chat started",
  status: "created",
});
exports.getThread = handle((req) => chatVisitor.getVisitorThread(req.tenantId, visitorToken(req)));
exports.postVisitorMessage = handle((req) => chatVisitor.postVisitorMessage(req.tenantId, visitorToken(req), req.body));
exports.reopenConversation = handle((req) => chatVisitor.reopenConversation(req.tenantId, visitorToken(req)), {
  message: "Chat reopened",
});
exports.updateVisitorContact = handle((req) => chatVisitor.updateVisitorContact(req.tenantId, visitorToken(req), req.body));
exports.markReadByVisitor = handle((req) => chatVisitor.markReadByVisitor(req.tenantId, visitorToken(req)));

// ── staff inbox ──

exports.listConversations = handle(async (req) =>
  toPage(
    req.pagination,
    await chatInbox.listConversations(req.tenantId, req.user._id, {
      ...req.query,
      skip: req.pagination.skip,
      limit: req.pagination.limit,
    }),
  ),
);
exports.getConversation = handle((req) => chatInbox.getConversation(req.tenantId, req.params.id));
function assertCanShareStock(req) {
  if (!req.body.product_ids?.length) return;
  if (!membershipService.requestPermissions(req).includes(SHARE_STOCK_PERMISSION)) {
    throw httpError("You need permission to share stock links.", 403);
  }
}

exports.postStaffMessage = handle(
  (req) => {
    assertCanShareStock(req);
    return chatInbox.postStaffMessage(req.tenantId, req.params.id, req.user, req.body);
  },
  { message: "Sent" },
);
exports.searchStock = handle((req) => chatStock.searchStock(req.tenantId, req.query.search));
/** Taking a chat yourself needs only reply; handing it on needs assign. */
function assertCanAssign(req) {
  const target = req.body.assigned_to;
  if (target === undefined || (target && String(target) === String(req.user._id))) return;
  if (!membershipService.requestPermissions(req).includes(ASSIGN_PERMISSION)) {
    throw httpError("You need permission to assign chats to others.", 403);
  }
}

exports.updateConversation = handle(
  (req) => {
    assertCanAssign(req);
    return chatInbox.updateConversation(req.tenantId, req.params.id, req.body, req.user);
  },
  { message: "Conversation updated" },
);
exports.markReadByStaff = handle((req) => chatInbox.markReadByStaff(req.tenantId, req.params.id, req.user._id));
exports.unreadCount = handle((req) => chatInbox.unreadCount(req.tenantId));
exports.listAssignees = handle((req) => chatInbox.listAssignees(req.tenantId));
exports.getSettings = handle((req) => chatSettings.getChatSettings(req.tenantId));
exports.updateSettings = handle((req) => chatSettings.updateChatSettings(req.tenantId, req.body), {
  message: "Chat settings saved",
});
