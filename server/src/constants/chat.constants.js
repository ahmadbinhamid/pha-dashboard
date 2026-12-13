// constants/chat.constants.js
// Storefront live chat: statuses, bot steps, limits and defaults.

// bot: with the greeter; open: waiting on staff; pending: on the customer.
const CONVERSATION_STATUS = Object.freeze({ BOT: "bot", OPEN: "open", PENDING: "pending", CLOSED: "closed" });

const MESSAGE_SENDER = Object.freeze({ VISITOR: "visitor", STAFF: "staff", BOT: "bot", SYSTEM: "system" });

const CHAT_TOPIC = Object.freeze({ PRODUCT: "product", ORDER: "order", STOCK: "stock", GENERAL: "general" });

const CHAT_TOPIC_LABEL = Object.freeze({
  [CHAT_TOPIC.PRODUCT]: "Finding a part",
  [CHAT_TOPIC.ORDER]: "An existing order",
  [CHAT_TOPIC.STOCK]: "Stock or availability",
  [CHAT_TOPIC.GENERAL]: "Something else",
});

// Where the greeter is in its short script; HANDOFF means staff own it.
const BOT_STEP = Object.freeze({ TOPIC: "topic", CONTACT: "contact", DETAILS: "details", HANDOFF: "handoff" });

// hours: open per settings.hours; staff_online: someone has the inbox open.
const AVAILABILITY_MODE = Object.freeze({ HOURS: "hours", STAFF_ONLINE: "staff_online", ALWAYS: "always" });

const CHAT_DEFAULTS = Object.freeze({
  BOT_NAME: "Parts assistant",
  GREETING: "Hi! Welcome to {site}. How can I help you today?",
  OFFLINE_MESSAGE: "We're offline right now. Leave a message with your email and we'll reply as soon as we're back.",
  TIMEZONE: "Australia/Melbourne",
  // Mon–Fri 8:30–17:00, matching typical trade counter hours.
  HOURS: Object.freeze([1, 2, 3, 4, 5].map((day) => Object.freeze({ day, open: "08:30", close: "17:00" }))),
});

const CHAT_LIMITS = Object.freeze({
  MESSAGE_MAX: 2000,
  // Visitor session lifetime; a returning shopper resumes within it.
  VISITOR_TOKEN_TTL: "30d",
  HISTORY_PAGE: 200,
  PREVIEW_LENGTH: 120,
});

const CHAT_TOKEN_PURPOSE = "chat_visitor";

const CHAT_ROOM = Object.freeze({
  staff: (tenantId) => `chat-staff:${tenantId}`,
  conversation: (conversationId) => `chat:${conversationId}`,
});

const CHAT_EVENT = Object.freeze({
  MESSAGE: "chat:message",
  CONVERSATION: "chat:conversation",
  TYPING: "chat:typing",
  READ: "chat:read",
  SUBSCRIBE: "chat:subscribe",
});

module.exports = {
  CONVERSATION_STATUS,
  MESSAGE_SENDER,
  CHAT_TOPIC,
  CHAT_TOPIC_LABEL,
  BOT_STEP,
  AVAILABILITY_MODE,
  CHAT_DEFAULTS,
  CHAT_LIMITS,
  CHAT_TOKEN_PURPOSE,
  CHAT_ROOM,
  CHAT_EVENT,
};
