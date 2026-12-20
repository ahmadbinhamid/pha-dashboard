// routes/chat.routes.js
// Storefront live chat (guest, token per thread) and the staff inbox.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const { resolveGuestTenant } = require("../middlewares/tenant");
const { chatStartLimiter, chatMessageLimiter } = require("../middlewares/rateLimit");
const pagination = require("../middlewares/pagination");
const validate = require("../middlewares/validate");
const v = require("../validators/chat.validation");
const ctrl = require("../controllers/chat.controller");

// Guest: X-Tenant-Slug picks the store, X-Chat-Token the visitor's thread.
const guest = resolveGuestTenant();
const mine = "/public/conversations/me";
router.get("/public/config", guest, asyncHandler(ctrl.publicConfig));
router.post("/public/conversations", chatStartLimiter, guest, validate(v.startConversation), asyncHandler(ctrl.startConversation));
router.get(mine, guest, asyncHandler(ctrl.getThread));
router.post(`${mine}/messages`, chatMessageLimiter, guest, validate(v.visitorMessage), asyncHandler(ctrl.postVisitorMessage));
router.post(`${mine}/reopen`, chatMessageLimiter, guest, asyncHandler(ctrl.reopenConversation));
router.post(`${mine}/contact`, chatMessageLimiter, guest, validate(v.visitorContact), asyncHandler(ctrl.updateVisitorContact));
router.post(`${mine}/read`, guest, asyncHandler(ctrl.markReadByVisitor));

const canView = requirePermission("messages.view");
const canReply = requirePermission("messages.reply");
const canManage = requirePermission("messages.manage");

router.get("/unread-count", auth(), canView, asyncHandler(ctrl.unreadCount));
router.get("/assignees", auth(), canView, asyncHandler(ctrl.listAssignees));
router.get("/settings", auth(), canView, asyncHandler(ctrl.getSettings));
router.put("/settings", auth(), canManage, validate(v.updateSettings), asyncHandler(ctrl.updateSettings));

// Stock to share in a reply: the composer's "Add Link Stock" search.
router.get("/stock", auth(), requirePermission("messages.share_stock"), validate(v.stockSearch), asyncHandler(ctrl.searchStock));

// Without messages.view_all these cover only your own and unassigned chats.
const list = [auth(), canView, validate(v.listConversations), pagination({ defaultLimit: 30 })];
router.get("/conversations", ...list, asyncHandler(ctrl.listConversations));
router.get("/conversations/:id", auth(), canView, validate(v.byIdParam), asyncHandler(ctrl.getConversation));
router.get("/conversations/:id/previous", auth(), canView, validate(v.byIdParam), asyncHandler(ctrl.listPreviousConversations));
router.post("/conversations/:id/notes", auth(), canReply, validate(v.note), asyncHandler(ctrl.addNote));
// Attaching stock also needs messages.share_stock, checked in the controller.
router.post("/conversations/:id/messages", auth(), canReply, validate(v.staffMessage), asyncHandler(ctrl.postStaffMessage));
router.post("/conversations/:id/read", auth(), canView, validate(v.byIdParam), asyncHandler(ctrl.markReadByStaff));
// Assigning someone else also needs messages.assign, checked in the controller.
router.patch("/conversations/:id", auth(), canReply, validate(v.updateConversation), asyncHandler(ctrl.updateConversation));

module.exports = router;
