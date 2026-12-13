// constants/campaign.constants.js
// Email campaigns: contact states, campaign lifecycle, schedules and limits.

const CONTACT_STATUS = Object.freeze({
  SUBSCRIBED: "subscribed",
  UNSUBSCRIBED: "unsubscribed",
  BOUNCED: "bounced",
});

const CONTACT_SOURCE = Object.freeze({
  NEWSLETTER: "newsletter",
  IMPORT: "import",
  CUSTOMER: "customer",
  MANUAL: "manual",
});

const CAMPAIGN_KIND = Object.freeze({
  ONE_TIME: "one_time",
  RECURRING: "recurring",
});

// active/paused are recurring-only; scheduled/sending/sent are one-time only.
const CAMPAIGN_STATUS = Object.freeze({
  DRAFT: "draft",
  SCHEDULED: "scheduled",
  SENDING: "sending",
  SENT: "sent",
  ACTIVE: "active",
  PAUSED: "paused",
});

const RUN_STATUS = Object.freeze({
  QUEUED: "queued",
  SENDING: "sending",
  COMPLETED: "completed",
  FAILED: "failed",
});

const AUDIENCE_TYPE = Object.freeze({
  ALL: "all",
  LISTS: "lists",
  CONTACTS: "contacts",
  SEGMENT: "segment",
});

// Wholesale means a trade account (Business) is on the customer or order.
const CUSTOMER_TYPE = Object.freeze({
  ANY: "any",
  RETAIL: "retail",
  WHOLESALE: "wholesale",
});

// How a run's mail leaves: the tenant's Mailjet, or the SMTP mailer.
const DELIVERY_TRANSPORT = Object.freeze({
  SMTP: "smtp",
  MAILJET: "mailjet",
});

// One recipient of a Mailjet run; engagement is tracked as timestamps.
const MESSAGE_STATUS = Object.freeze({
  QUEUED: "queued",
  SENDING: "sending",
  SENT: "sent",
  FAILED: "failed",
  SKIPPED: "skipped",
});

// Run counters that tracking events move; each counts a recipient once.
const ENGAGEMENT_FIELDS = Object.freeze({
  delivered: "delivered_at",
  opened: "opened_at",
  clicked: "clicked_at",
  bounced: "bounced_at",
  spam: "spam_at",
  blocked: "blocked_at",
  unsubscribed: "unsubscribed_at",
});

const RECURRENCE_FREQUENCY = Object.freeze({
  WEEKLY: "weekly",
  FORTNIGHTLY: "fortnightly",
  MONTHLY: "monthly",
});

const DELIVERY_RESULT = Object.freeze({
  SENT: "sent",
  FAILED: "failed",
  SKIPPED: "skipped",
});

const CAMPAIGN_JOB = Object.freeze({
  FANOUT: "campaign_fanout",
  SEND: "campaign_send",
  SEND_BATCH: "campaign_send_batch",
  STATS_SYNC: "campaign_stats_sync",
  TEST: "campaign_test",
  SWEEP: "campaign_schedule_sweep",
  FOLLOW_UP_SWEEP: "follow_up_sweep",
  FOLLOW_UP_SEND: "follow_up_send",
  AUTOMATION_SWEEP: "automation_sweep",
  AUTOMATION_SEND: "automation_send",
});

// Day 29-31 doesn't exist every month, so monthly sends cap at the 28th.
const MAX_MONTHLY_DAY = 28;
const DEFAULT_TIMEZONE = "Australia/Sydney";

const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
const IMPORT_MAX_ROWS = 50000;
const IMPORT_CHUNK_SIZE = 500;
const FANOUT_CHUNK_SIZE = 500;
const SWEEP_BATCH_SIZE = 20;
// Emails resolved per query while walking a segment.
const SEGMENT_CHUNK_SIZE = 500;
const SEGMENT_MAX_IDS = 100;
const EXPORT_MAX_ROWS = 200000;

const LIST_NAME_MAX = 60;
const MAX_LISTS_PER_CONTACT = 20;

// Lower-cased header text mapped to a contact field, so most sheets just work.
const IMPORT_HEADER_ALIASES = Object.freeze({
  email: "email",
  "email address": "email",
  "e-mail": "email",
  "first name": "first_name",
  firstname: "first_name",
  "given name": "first_name",
  "last name": "last_name",
  lastname: "last_name",
  surname: "last_name",
  "family name": "last_name",
  name: "name",
  "full name": "name",
  list: "lists",
  lists: "lists",
  tags: "lists",
});

// Email builder blocks; "columns" holds leaf blocks, never another column.
const DESIGN_BLOCK = Object.freeze({
  HEADING: "heading",
  TEXT: "text",
  BUTTON: "button",
  IMAGE: "image",
  LOGO: "logo",
  DIVIDER: "divider",
  SPACER: "spacer",
  PRODUCTS: "products",
  SOCIAL: "social",
  COLUMNS: "columns",
  DISCOUNT: "discount",
  VIDEO: "video",
  COUNTDOWN: "countdown",
  HEADER: "header",
  FOOTER: "footer",
});

// Header and footer span the email, so they never go inside a column.
const DESIGN_LEAF_BLOCKS = Object.freeze([
  DESIGN_BLOCK.HEADING,
  DESIGN_BLOCK.TEXT,
  DESIGN_BLOCK.BUTTON,
  DESIGN_BLOCK.IMAGE,
  DESIGN_BLOCK.DIVIDER,
  DESIGN_BLOCK.SPACER,
  DESIGN_BLOCK.DISCOUNT,
  DESIGN_BLOCK.VIDEO,
  DESIGN_BLOCK.COUNTDOWN,
]);

// Web-safe stacks only: email clients ignore web fonts almost everywhere.
const DESIGN_FONTS = Object.freeze({
  arial: "Arial, Helvetica, sans-serif",
  helvetica: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  verdana: "Verdana, Geneva, sans-serif",
  trebuchet: "'Trebuchet MS', Tahoma, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
  times: "'Times New Roman', Times, serif",
});

const SOCIAL_NETWORKS = Object.freeze(["facebook", "instagram", "x", "youtube", "tiktok", "linkedin", "website"]);

const DESIGN_LIMITS = Object.freeze({
  MAX_BLOCKS: 60,
  MAX_COLUMN_BLOCKS: 8,
  MAX_PRODUCTS: 6,
  MAX_SOCIAL_LINKS: 7,
  MIN_COLUMNS: 1,
  MAX_COLUMNS: 4,
  MAX_NAV_LINKS: 6,
  MIN_WIDTH: 480,
  MAX_WIDTH: 720,
});

// Rendered size of the countdown image; emails show it at this width.
const COUNTDOWN_IMAGE = Object.freeze({ WIDTH: 360, HEIGHT: 96 });

const MAX_SELECTED_CONTACTS = 500;
const MAX_TEMPLATES = 100;
const TEMPLATE_NAME_MAX = 80;

// Merge tags staff can drop into a campaign body or subject.
// Contact tags plus store tags; "{{first_name|mate}}" sets a fallback.
const MERGE_TAGS = Object.freeze([
  "first_name",
  "last_name",
  "full_name",
  "email",
  "store_name",
  "store_phone",
  "store_email",
]);

module.exports = {
  CONTACT_STATUS,
  CONTACT_SOURCE,
  CAMPAIGN_KIND,
  CAMPAIGN_STATUS,
  RUN_STATUS,
  AUDIENCE_TYPE,
  CUSTOMER_TYPE,
  DELIVERY_TRANSPORT,
  MESSAGE_STATUS,
  ENGAGEMENT_FIELDS,
  RECURRENCE_FREQUENCY,
  DELIVERY_RESULT,
  CAMPAIGN_JOB,
  MAX_MONTHLY_DAY,
  DEFAULT_TIMEZONE,
  IMPORT_MAX_BYTES,
  IMPORT_MAX_ROWS,
  IMPORT_CHUNK_SIZE,
  FANOUT_CHUNK_SIZE,
  SWEEP_BATCH_SIZE,
  SEGMENT_CHUNK_SIZE,
  SEGMENT_MAX_IDS,
  EXPORT_MAX_ROWS,
  LIST_NAME_MAX,
  MAX_LISTS_PER_CONTACT,
  IMPORT_HEADER_ALIASES,
  MERGE_TAGS,
  DESIGN_BLOCK,
  DESIGN_LEAF_BLOCKS,
  DESIGN_FONTS,
  SOCIAL_NETWORKS,
  DESIGN_LIMITS,
  COUNTDOWN_IMAGE,
  MAX_SELECTED_CONTACTS,
  MAX_TEMPLATES,
  TEMPLATE_NAME_MAX,
};
