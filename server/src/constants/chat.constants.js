// constants/chat.constants.js
// Storefront live chat: statuses, bot steps, limits and defaults.

// bot: with the greeter; open: waiting on staff; pending: on the customer.
const CONVERSATION_STATUS = Object.freeze({ BOT: "bot", OPEN: "open", PENDING: "pending", CLOSED: "closed" });

// Why a closed thread closed; "inactive" is the 48-hour sweep.
const CLOSE_REASON = Object.freeze({ MANUAL: "manual", INACTIVE: "inactive" });

// note: written by staff for staff; it must never reach the visitor.
const MESSAGE_SENDER = Object.freeze({ VISITOR: "visitor", STAFF: "staff", BOT: "bot", SYSTEM: "system", NOTE: "note" });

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
  // Stock links one staff message may carry.
  LINKS_MAX: 10,
  STOCK_SEARCH_LIMIT: 12,
  SEARCH_MAX: 60,
  // Earlier chats listed for one customer.
  PREVIOUS_MAX: 30,
});

// Why a stock record can't be shared as available in chat.
const STOCK_SHARE_BLOCK = Object.freeze({
  DRAFT: "draft",
  UNPUBLISHED: "unpublished",
  OUT_OF_STOCK: "out_of_stock",
});

const STOCK_SHARE_BLOCK_MESSAGE = Object.freeze({
  [STOCK_SHARE_BLOCK.DRAFT]: "This stock is a draft, so it isn't on the storefront.",
  [STOCK_SHARE_BLOCK.UNPUBLISHED]: "This stock isn't published on the storefront.",
  [STOCK_SHARE_BLOCK.OUT_OF_STOCK]: "This stock is sold or out of stock.",
});

// Lines the system adds to a thread.
const CHAT_SYSTEM_LINE = Object.freeze({
  CLOSED: "This chat was closed. Send a message any time to start again.",
  CLOSED_INACTIVE: "This chat was closed after 48 hours without a reply.",
  REOPENED: "The customer reopened this chat.",
});

const CHAT_TOKEN_PURPOSE = "chat_visitor";

const CHAT_ROOM = Object.freeze({
  // Everyone on the inbox; counts who is online, never sent chat content.
  staff: (tenantId) => `chat-staff:${tenantId}`,
  staffAll: (tenantId) => `chat-staff-all:${tenantId}`,
  staffUnassigned: (tenantId) => `chat-staff-unassigned:${tenantId}`,
  staffMember: (tenantId, userId) => `chat-staff-member:${tenantId}:${userId}`,
  conversation: (conversationId) => `chat:${conversationId}`,
});

const CHAT_EVENT = Object.freeze({
  MESSAGE: "chat:message",
  CONVERSATION: "chat:conversation",
  // The chat changed hands; teammates who lost sight of it refetch.
  MOVED: "chat:moved",
  TYPING: "chat:typing",
  READ: "chat:read",
  SUBSCRIBE: "chat:subscribe",
});

module.exports = {
  CONVERSATION_STATUS,
  CLOSE_REASON,
  MESSAGE_SENDER,
  CHAT_TOPIC,
  CHAT_TOPIC_LABEL,
  BOT_STEP,
  AVAILABILITY_MODE,
  CHAT_DEFAULTS,
  CHAT_LIMITS,
  STOCK_SHARE_BLOCK,
  STOCK_SHARE_BLOCK_MESSAGE,
  CHAT_SYSTEM_LINE,
  CHAT_TOKEN_PURPOSE,
  CHAT_ROOM,
  CHAT_EVENT,
};
