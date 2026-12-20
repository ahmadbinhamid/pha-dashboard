// Campaign and contact option lists, labels and badges.

import { PERMISSIONS, type Permission } from "@/config/permissions";
import type {
  MergeTagOption,
  AudienceType,
  CampaignKind,
  CampaignStatus,
  CampaignsTab,
  CampaignSegment,
  ContactSource,
  CustomerType,
  DeliveryTransport,
  ContactStatus,
  RecurrenceFrequency,
  RunStatus,
} from "@/types/campaign";

type BadgeVariant = "default" | "ok" | "warn" | "danger" | "muted" | "outline";

export const CAMPAIGNS_BASE_PATH = "/campaigns";
export const CAMPAIGNS_TABS: readonly CampaignsTab[] = ["campaigns", "automations", "follow-ups", "feedback", "contacts"];

export const CAMPAIGNS_TAB_LABEL: Record<CampaignsTab, string> = {
  campaigns: "Campaigns",
  automations: "Automations",
  "follow-ups": "Follow-ups",
  feedback: "Feedback",
  contacts: "Contacts",
};

// Each tab is its own feature, so a role may hold some and not others.
export const CAMPAIGNS_TAB_PERMISSION: Record<CampaignsTab, Permission> = {
  campaigns: PERMISSIONS.campaigns.view,
  automations: PERMISSIONS.automations.view,
  "follow-ups": PERMISSIONS.followUps.view,
  feedback: PERMISSIONS.feedback.view,
  contacts: PERMISSIONS.contacts.view,
};

// The page opens for anyone who can see at least one of its tabs.
export const CAMPAIGNS_PAGE_PERMISSIONS: readonly Permission[] = Object.values(CAMPAIGNS_TAB_PERMISSION);

export const CAMPAIGN_STATUS_BADGE: Record<CampaignStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: "Draft", variant: "muted" },
  scheduled: { label: "Scheduled", variant: "warn" },
  sending: { label: "Sending", variant: "warn" },
  sent: { label: "Sent", variant: "ok" },
  active: { label: "Active", variant: "ok" },
  paused: { label: "Paused", variant: "muted" },
};

export const RUN_STATUS_BADGE: Record<RunStatus, { label: string; variant: BadgeVariant }> = {
  queued: { label: "Queued", variant: "muted" },
  sending: { label: "Sending", variant: "warn" },
  completed: { label: "Completed", variant: "ok" },
  failed: { label: "Failed", variant: "danger" },
};

export const CONTACT_STATUS_BADGE: Record<ContactStatus, { label: string; variant: BadgeVariant }> = {
  subscribed: { label: "Subscribed", variant: "ok" },
  unsubscribed: { label: "Unsubscribed", variant: "muted" },
  bounced: { label: "Bounced", variant: "danger" },
};

export const CONTACT_SOURCE_LABEL: Record<ContactSource, string> = {
  newsletter: "Website signup",
  import: "Imported",
  customer: "Customer opt-in",
  manual: "Added by staff",
};

export const CAMPAIGN_KIND_OPTIONS: { value: CampaignKind; label: string; description: string }[] = [
  { value: "one_time", label: "One-off campaign", description: "Goes out once, straight away or at a time you pick." },
  { value: "recurring", label: "Recurring newsletter", description: "Goes out every week, fortnight or month." },
];

export const CAMPAIGN_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  ...Object.entries(CAMPAIGN_STATUS_BADGE).map(([value, { label }]) => ({ value, label })),
];

export const CONTACT_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All contacts" },
  ...Object.entries(CONTACT_STATUS_BADGE).map(([value, { label }]) => ({ value, label })),
];

export const AUDIENCE_OPTIONS: { value: AudienceType; label: string }[] = [
  { value: "all", label: "All subscribers" },
  { value: "lists", label: "Lists" },
  { value: "contacts", label: "Pick contacts" },
  { value: "segment", label: "Customer segment" },
];

export const CUSTOMER_TYPE_OPTIONS: { value: CustomerType; label: string }[] = [
  { value: "any", label: "All customers" },
  { value: "retail", label: "Retail" },
  { value: "wholesale", label: "Wholesale (trade accounts)" },
];

// "any" leaves purchase recency out of the segment.
export const PURCHASE_WINDOW_OPTIONS = [
  { value: "any", label: "Any time, or never" },
  { value: "30", label: "In the last 30 days" },
  { value: "90", label: "In the last 3 months" },
  { value: "180", label: "In the last 6 months" },
  { value: "365", label: "In the last year" },
];

export const EMPTY_SEGMENT: CampaignSegment = {
  customer_type: "any",
  business_ids: [],
  category_ids: [],
  purchased_within_days: null,
  min_orders: null,
  min_spend: null,
};

export const DELIVERY_TRANSPORT_LABEL: Record<DeliveryTransport, string> = {
  mailjet: "Mailjet",
  smtp: "SMTP mailbox",
};

export const ANALYTICS_RANGE_OPTIONS = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 3 months" },
  { value: "365", label: "Last 12 months" },
  { value: "all", label: "All time" },
];
export const DEFAULT_ANALYTICS_RANGE = "90";

export const FREQUENCY_OPTIONS: { value: RecurrenceFrequency; label: string }[] = [
  { value: "weekly", label: "Every week" },
  { value: "fortnightly", label: "Every two weeks" },
  { value: "monthly", label: "Every month" },
];

export const WEEKDAY_OPTIONS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(
  (label, i) => ({ value: String(i), label }),
);

// Mirrors the server's MAX_MONTHLY_DAY: not every month has a 29th-31st.
export const MAX_MONTHLY_DAY = 28;
export const MONTH_DAY_OPTIONS = Array.from({ length: MAX_MONTHLY_DAY }, (_, i) => ({
  value: String(i + 1),
  label: String(i + 1),
}));

// Mirrors the server's DEFAULT_TIMEZONE; stores trade on Australian time.
export const DEFAULT_CAMPAIGN_TIMEZONE = "Australia/Sydney";
export const TIMEZONE_OPTIONS = [
  { value: "Australia/Sydney", label: "Sydney / Canberra (AEST)" },
  { value: "Australia/Melbourne", label: "Melbourne (AEST)" },
  { value: "Australia/Hobart", label: "Hobart (AEST)" },
  { value: "Australia/Brisbane", label: "Brisbane (no DST)" },
  { value: "Australia/Adelaide", label: "Adelaide (ACST)" },
  { value: "Australia/Darwin", label: "Darwin (no DST)" },
  { value: "Australia/Perth", label: "Perth (AWST)" },
];

// Mirrors server MERGE_TAGS; a fallback follows a bar: {{first_name|mate}}.
export const MERGE_TAGS: MergeTagOption[] = [
  { name: "first_name", label: "First name", insert: "{{first_name|there}}", sample: "Sam" },
  { name: "last_name", label: "Last name", insert: "{{last_name}}", sample: "Taylor" },
  { name: "full_name", label: "Full name", insert: "{{full_name}}", sample: "Sam Taylor" },
  { name: "email", label: "Email", insert: "{{email}}", sample: "sam@example.com" },
  { name: "store_name", label: "Store name", insert: "{{store_name}}", sample: "Your store" },
  { name: "store_phone", label: "Store phone", insert: "{{store_phone}}", sample: "03 9000 0000" },
  { name: "store_email", label: "Store email", insert: "{{store_email}}", sample: "hello@store.example" },
];

export const IMPORT_COLUMNS_HINT = "Email (required), First name, Last name, Lists";
export const IMPORT_ACCEPT = ".xlsx,.csv";
export const IMPORT_MAX_MB = 5;

// Runs still in flight refresh on this interval so counters move live.
export const LIVE_RUN_REFETCH_MS = 4000;

// Mirrors the server's MAX_SELECTED_CONTACTS for a hand-picked audience.
export const MAX_SELECTED_CONTACTS = 500;
