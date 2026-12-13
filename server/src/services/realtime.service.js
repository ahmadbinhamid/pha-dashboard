// services/realtime.service.js
// Staff sockets: tenant-scoped rooms for alerts and live order changes.

const mongoose = require("mongoose");
const membershipService = require("./membership.service");
const websocketService = require("./websocket.service");
const { MEMBERSHIP_STATUS } = require("../constants/access.constants");
const { REALTIME_ROOM, REALTIME_EVENT } = require("../constants/realtime.constants");
const { logger } = require("../loaders/logging");

const ORDERS_PERMISSION = "orders.view";

/** Joins only rooms this member may see; one tenant at a time. */
async function subscribeStaff(socket, tenantId) {
  const userId = socket.user?.sub;
  if (!userId || !mongoose.isValidObjectId(tenantId)) return false;
  const membership = await membershipService.getMembership(userId, tenantId);
  if (membership?.status !== MEMBERSHIP_STATUS.ACTIVE) return false;

  await Promise.all((socket.data.staffRooms ?? []).map((room) => socket.leave(room)));
  const rooms = [REALTIME_ROOM.user(tenantId, userId)];
  if (membershipService.requestPermissions({ membership }).includes(ORDERS_PERMISSION)) {
    rooms.push(REALTIME_ROOM.orders(tenantId));
  }
  socket.data.staffRooms = rooms;
  await socket.join(rooms);
  return true;
}

function handleConnection(socket) {
  socket.on(REALTIME_EVENT.SUBSCRIBE, async (body, ack) => {
    const reply = typeof ack === "function" ? ack : () => {};
    try {
      reply({ ok: await subscribeStaff(socket, body?.tenantId) });
    } catch (err) {
      logger.warn({ message: "Staff socket subscribe failed", err: err.message });
      reply({ ok: false });
    }
  });
}

function registerStaffSockets() {
  websocketService.onConnection(handleConnection);
}

/** Live bell update for these people, in this tenant's dashboard only. */
function emitNotification(tenantId, userIds, notification) {
  const rooms = userIds.map((id) => REALTIME_ROOM.user(tenantId, id));
  if (rooms.length) websocketService.emitToRoom(rooms, REALTIME_EVENT.NOTIFICATION, notification);
}

/** Id only: open pages refetch, so nothing sensitive rides the socket. */
function broadcastOrderUpdated(order) {
  websocketService.emitToRoom(REALTIME_ROOM.orders(order.tenant_id), REALTIME_EVENT.ORDER_UPDATED, {
    order_id: String(order._id),
  });
}

module.exports = { registerStaffSockets, subscribeStaff, emitNotification, broadcastOrderUpdated };
