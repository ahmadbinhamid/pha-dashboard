// constants/realtime.constants.js
// Staff socket rooms and events; every room is scoped to one tenant.

const REALTIME_ROOM = Object.freeze({
  user: (tenantId, userId) => `user:${tenantId}:${userId}`,
  orders: (tenantId) => `orders:${tenantId}`,
});

const REALTIME_EVENT = Object.freeze({
  SUBSCRIBE: "staff:subscribe",
  NOTIFICATION: "notification:new",
  ORDER_UPDATED: "order:updated",
});

module.exports = { REALTIME_ROOM, REALTIME_EVENT };
