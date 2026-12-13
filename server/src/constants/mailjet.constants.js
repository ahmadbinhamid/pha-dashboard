// constants/mailjet.constants.js
// Mailjet: API endpoints, batch sizes, sender and webhook event vocabularies.

const MAILJET = Object.freeze({
  BASE_URL: "https://api.mailjet.com",
  SEND_PATH: "/v3.1/send",
  USER_PATH: "/v3/REST/user",
  SENDER_PATH: "/v3/REST/sender",
  CALLBACK_PATH: "/v3/REST/eventcallbackurl",
  CAMPAIGN_PATH: "/v3/REST/campaign",
  STATS_PATH: "/v3/REST/statcounters",
  TIMEOUT_MS: 15000,
  // Send API v3.1 accepts at most 50 messages per request.
  SEND_BATCH_SIZE: 50,
  // Mailjet caps CustomID at 64 characters.
  CUSTOM_ID_MAX: 64,
});

const SENDER_STATUS = Object.freeze({
  NONE: "none",
  PENDING: "pending",
  ACTIVE: "active",
});

// Mailjet's own names for the events it posts to a callback URL.
const MAILJET_EVENT = Object.freeze({
  SENT: "sent",
  OPEN: "open",
  CLICK: "click",
  BOUNCE: "bounce",
  SPAM: "spam",
  BLOCKED: "blocked",
  UNSUB: "unsub",
});

// Version 2 groups events into one POST, at most once a second.
const CALLBACK_VERSION = 2;

// CustomID prefixes, so a webhook event can be routed to what sent it.
const CUSTOM_ID_PREFIX = Object.freeze({
  CAMPAIGN_MESSAGE: "cm",
  FOLLOW_UP: "fu",
  AUTOMATION: "au",
  MARKETING: "mk",
});

// Finished Mailjet runs keep pulling stats this long, at this interval.
const STATS_SYNC_WINDOW_DAYS = 14;
const STATS_SYNC_INTERVAL_MINUTES = 60;
const STATS_SYNC_BATCH_SIZE = 20;

module.exports = {
  MAILJET,
  SENDER_STATUS,
  MAILJET_EVENT,
  CALLBACK_VERSION,
  CUSTOM_ID_PREFIX,
  STATS_SYNC_WINDOW_DAYS,
  STATS_SYNC_INTERVAL_MINUTES,
  STATS_SYNC_BATCH_SIZE,
};
