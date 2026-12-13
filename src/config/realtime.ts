// Mirrors server REALTIME_EVENT: staff socket events.
export const REALTIME_EVENT = {
  SUBSCRIBE: "staff:subscribe",
  NOTIFICATION: "notification:new",
  ORDER_UPDATED: "order:updated",
} as const;

// Mirrors public/push-sw.js: a tapped alert asks the open tab to navigate.
export const PUSH_NAVIGATE_MESSAGE = "push:navigate";
