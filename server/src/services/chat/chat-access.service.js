// services/chat/chat-access.service.js
// Who on the team may see a chat, as a query, a check and socket rooms.

const { httpError } = require("../../utils/http/httpError");
const { CHAT_ROOM } = require("../../constants/chat.constants");

const CHAT_PERMISSION = Object.freeze({
  VIEW: "messages.view",
  VIEW_ALL: "messages.view_all",
  ASSIGN: "messages.assign",
  SHARE_STOCK: "messages.share_stock",
});

/** The teammate reading the inbox, and whether others' chats are included. */
const toViewer = (user, permissions) => ({ user, viewAll: permissions.includes(CHAT_PERMISSION.VIEW_ALL) });

/** Unassigned chats stay open to everyone, or nobody could pick them up. */
const visibleFilter = ({ user, viewAll }) => (viewAll ? {} : { assigned_to: { $in: [null, user._id] } });

const ownerId = (conv) => (conv.assigned_to ? String(conv.assigned_to._id ?? conv.assigned_to) : null);

function canSee(conv, { user, viewAll }) {
  const owner = ownerId(conv);
  return viewAll || !owner || owner === String(user._id);
}

function assertCanSee(conv, viewer) {
  if (!canSee(conv, viewer)) throw httpError("This chat is with another teammate.", 403);
}

/** Rooms of the staff who may see a chat only because of its owner. */
const ownerRoom = (tenantId, owner) => (owner ? CHAT_ROOM.staffMember(tenantId, owner) : CHAT_ROOM.staffUnassigned(tenantId));

const staffRooms = (conv) => [CHAT_ROOM.staffAll(conv.tenant_id), ownerRoom(conv.tenant_id, ownerId(conv))];

/** Rooms one teammate's socket joins; `staff` only counts who is online. */
const viewerRooms = (tenantId, { user, viewAll }) => [
  CHAT_ROOM.staff(tenantId),
  ...(viewAll ? [CHAT_ROOM.staffAll(tenantId)] : [ownerRoom(tenantId, null), ownerRoom(tenantId, user._id)]),
];

module.exports = { CHAT_PERMISSION, toViewer, visibleFilter, ownerId, canSee, assertCanSee, ownerRoom, staffRooms, viewerRooms };
