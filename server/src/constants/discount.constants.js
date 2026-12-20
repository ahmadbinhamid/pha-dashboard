// constants/discount.constants.js
// Discount types, targeting, derived status and code format.

const DISCOUNT_TYPE = Object.freeze({
  PERCENT: "percent",
  FIXED: "fixed",
  FREE_SHIPPING: "free_shipping",
});

const DISCOUNT_SCOPE = Object.freeze({ STOREWIDE: "storewide", CATEGORIES: "categories" });

// Order numbers count paid, uncancelled website orders on the email, from 1.
const MAX_ORDER_NUMBER = 100;

// Derived from active/dates/usage at read time, never stored.
const DISCOUNT_STATUS = Object.freeze({
  LIVE: "live",
  SCHEDULED: "scheduled",
  PAUSED: "paused",
  ENDED: "ended",
  EXHAUSTED: "exhausted",
});

// Codes are matched case-insensitively and stored upper-case.
const PROMO_CODE_PATTERN = /^[A-Z0-9._-]{3,24}$/;

const MAX_PERCENT_OFF = 90;

const UNIQUE_CODE = Object.freeze({
  // No 0/O or 1/I, so a code read off a phone is typed right first time.
  ALPHABET: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  LENGTH: 6,
  PREFIX_PATTERN: /^[A-Z0-9]{2,10}$/,
  DEFAULT_PREFIX: "WELCOME",
  MAX_VALID_DAYS: 365,
  ISSUE_ATTEMPTS: 5,
});

const RECENT_REDEMPTIONS_LIMIT = 50;

// Staff-issued single-use codes; each carries its own amount and minimum.
const ONE_TIME_DISCOUNT_STATUS = Object.freeze({ AVAILABLE: "available", REDEEMED: "redeemed", DISABLED: "disabled" });

const ONE_TIME_DISCOUNT_EVENT = Object.freeze({
  GENERATED: "generated",
  EMAILED: "emailed",
  RESERVED: "reserved",
  RELEASED: "released",
  REDEEMED: "redeemed",
  DISABLED: "disabled",
  // A second paid order carried the code; kept for audit, never expected.
  DUPLICATE_USE: "duplicate_use",
});

const ONE_TIME_DISCOUNT = Object.freeze({
  CODE_PREFIX: "PM",
  NAME: "One-time discount",
  PERCENT_MIN: 0.5,
  PERCENT_MAX: MAX_PERCENT_OFF,
  AMOUNT_MIN: 1,
  AMOUNT_MAX: 100_000,
  MIN_SPEND_MAX_CENTS: 100_000_000,
  // History entries kept per code; the oldest drop off first.
  EVENTS_MAX: 50,
});

// Shopper-facing checkout messages, worded as the brief specifies.
const ONE_TIME_DISCOUNT_MESSAGE = Object.freeze({
  REDEEMED: "This discount code has already been used and is no longer valid.",
  DISABLED: "This discount code is no longer valid.",
  IN_USE: "This discount code is being used in another checkout.",
  minimumSpend: (amount) => `Your order does not meet the minimum spend requirement of ${amount} for this discount.`,
});

module.exports = {
  DISCOUNT_TYPE,
  DISCOUNT_SCOPE,
  MAX_ORDER_NUMBER,
  DISCOUNT_STATUS,
  PROMO_CODE_PATTERN,
  MAX_PERCENT_OFF,
  UNIQUE_CODE,
  RECENT_REDEMPTIONS_LIMIT,
  ONE_TIME_DISCOUNT_STATUS,
  ONE_TIME_DISCOUNT_EVENT,
  ONE_TIME_DISCOUNT,
  ONE_TIME_DISCOUNT_MESSAGE,
};
