// utils/notificationAlert.js
// A saved notification as the push alert a device shows and opens.

const { NOTIFICATION_TYPE } = require("../constants/notification.constants");

/** Dashboard path a tap opens; mirrors the bell's own links. */
function alertUrl({ type, data }) {
  if (type === NOTIFICATION_TYPE.CHAT_NEW) return `/messages?c=${data.conversation_id}`;
  if (type === NOTIFICATION_TYPE.PAYMENT_REVIEW) return "/payments";
  return `/orders/${data.order_id}`;
}

/** Alerts sharing a tag replace each other on the device. */
function alertTag({ type, data }) {
  return `${type}:${data.conversation_id ?? data.payment_id ?? data.order_id}`;
}

/** Store name in the title, for staff who work in more than one store. */
function toPushAlert(notification, storeName) {
  return {
    title: storeName ? `${notification.title} · ${storeName}` : notification.title,
    body: notification.message,
    url: alertUrl(notification),
    tag: alertTag(notification),
  };
}

module.exports = { toPushAlert };
