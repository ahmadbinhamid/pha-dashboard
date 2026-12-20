// controllers/chat.controller.js

const chatSettings = require("../services/chat/chat-settings.service");
const chatVisitor = require("../services/chat/chat-visitor.service");
const chatInbox = require("../services/chat/chat-inbox.service");
const chatStock = require("../services/chat/chat-stock.service");
const membershipService = require("../services/membership.service");
const { CHAT_PERMISSION, toViewer } = require("../services/chat/chat-access.service");
const { handle, toPage } = require("../utils/http/handle");
const { httpError } = require("../utils/http/httpError");

const permissionsOf = (req) => membershipService.requestPermissions(req);
const viewerOf = (req) => toViewer(req.user, permissionsOf(req));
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
    await chatInbox.listConversations(req.tenantId, viewerOf(req), {
      ...req.query,
      skip: req.pagination.skip,
      limit: req.pagination.limit,
    }),
  ),
);
exports.getConversation = handle((req) => chatInbox.getConversation(req.tenantId, req.params.id, viewerOf(req)));
exports.listPreviousConversations = handle((req) =>
  chatInbox.listPreviousConversations(req.tenantId, req.params.id, viewerOf(req)),
);

function assertCanShareStock(req) {
  if (!req.body.product_ids?.length) return;
  if (!permissionsOf(req).includes(CHAT_PERMISSION.SHARE_STOCK)) {
    throw httpError("You need permission to share stock links.", 403);
  }
}

exports.postStaffMessage = handle(
  (req) => {
    assertCanShareStock(req);
    return chatInbox.postStaffMessage(req.tenantId, req.params.id, viewerOf(req), req.body);
  },
  { message: "Sent" },
);
exports.addNote = handle((req) => chatInbox.addNote(req.tenantId, req.params.id, viewerOf(req), req.body), {
  message: "Note added",
});
exports.searchStock = handle((req) => chatStock.searchStock(req.tenantId, req.query.search));
/** Taking a chat yourself needs only reply; handing it on needs assign. */
function assertCanAssign(req) {
  const target = req.body.assigned_to;
  if (target === undefined || (target && String(target) === String(req.user._id))) return;
  if (!permissionsOf(req).includes(CHAT_PERMISSION.ASSIGN)) {
    throw httpError("You need permission to assign chats to others.", 403);
  }
}

exports.updateConversation = handle(
  (req) => {
    assertCanAssign(req);
    return chatInbox.updateConversation(req.tenantId, req.params.id, req.body, viewerOf(req));
  },
  { message: "Conversation updated" },
);
exports.markReadByStaff = handle((req) => chatInbox.markReadByStaff(req.tenantId, req.params.id, viewerOf(req)));
exports.unreadCount = handle((req) => chatInbox.unreadCount(req.tenantId, viewerOf(req)));
exports.listAssignees = handle((req) => chatInbox.listAssignees(req.tenantId));
exports.getSettings = handle((req) => chatSettings.getChatSettings(req.tenantId));
exports.updateSettings = handle((req) => chatSettings.updateChatSettings(req.tenantId, req.body), {
  message: "Chat settings saved",
});
