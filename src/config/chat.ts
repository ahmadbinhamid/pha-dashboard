// Storefront live chat: socket events, labels, badges and option lists.

import { Clock, Globe, Users, type LucideIcon } from "lucide-react";
import type {
  ChatAvailabilityMode,
  ChatStockResult,
  ChatTopic,
  ConversationStatus,
  ConversationStatusFilter,
  ConversationSummary,
  ConversationView,
} from "@/types/chat";

type BadgeVariant = "default" | "ok" | "warn" | "danger" | "muted" | "outline";

// Mirrors server CHAT_EVENT.
export const CHAT_EVENT = {
  MESSAGE: "chat:message",
  CONVERSATION: "chat:conversation",
  MOVED: "chat:moved",
  TYPING: "chat:typing",
  SUBSCRIBE: "chat:subscribe",
} as const;

export const CHAT_PAGE_SIZE = 30;
// Mirrors server CHAT_LIMITS.MESSAGE_MAX.
export const CHAT_MESSAGE_MAX = 2000;

export const CONVERSATION_STATUS_BADGE: Record<ConversationStatus, { label: string; variant: BadgeVariant }> = {
  bot: { label: "With assistant", variant: "muted" },
  open: { label: "Needs reply", variant: "warn" },
  pending: { label: "Awaiting customer", variant: "default" },
  closed: { label: "Closed", variant: "muted" },
};

// Auto-closed by the server after its idle window; staff filter on these.
export const CLOSED_INACTIVE_BADGE = { label: "Closed – Inactive", variant: "muted" as BadgeVariant };

export const conversationBadge = ({ status, close_reason }: Pick<ConversationSummary, "status" | "close_reason">) =>
  status === "closed" && close_reason === "inactive" ? CLOSED_INACTIVE_BADGE : CONVERSATION_STATUS_BADGE[status];

// Mirrors server CHAT_LIMITS.LINKS_MAX.
export const CHAT_STOCK_LINKS_MAX = 10;

export const STOCK_AVAILABILITY_BADGE: Record<ChatStockResult["stock_status"], { label: string; variant: BadgeVariant }> = {
  in_stock: { label: "In stock", variant: "ok" },
  low_stock: { label: "Low stock", variant: "warn" },
  out_of_stock: { label: "Out of stock", variant: "danger" },
};

export const CHAT_TOPIC_LABEL: Record<ChatTopic, string> = {
  product: "Finding a part",
  order: "An existing order",
  stock: "Stock or availability",
  general: "Something else",
};

export const CONVERSATION_VIEW_OPTIONS: { value: ConversationView; label: string }[] = [
  { value: "inbox", label: "Inbox" },
  { value: "history", label: "History" },
];

// The first option is each view's default.
export const CONVERSATION_VIEW_STATUSES: Record<ConversationView, { value: ConversationStatusFilter; label: string }[]> = {
  inbox: [
    { value: "active", label: "All open" },
    { value: "open", label: "Needs reply" },
    { value: "pending", label: "Awaiting customer" },
    { value: "bot", label: "With assistant" },
  ],
  history: [
    { value: "closed", label: "All closed" },
    { value: "manual", label: "Closed by staff" },
    { value: "inactive", label: "Closed – Inactive" },
  ],
};

// "" is the unfiltered choice; SingleSelect values are strings.
export const CONVERSATION_ASSIGNED_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Anyone" },
  { value: "me", label: "Assigned to me" },
  { value: "unassigned", label: "Unassigned" },
];

// Staff can set these; "bot" is only ever the greeter's own state.
export const CONVERSATION_STATUS_OPTIONS: { value: Exclude<ConversationStatus, "bot">; label: string }[] = [
  { value: "open", label: "Needs reply" },
  { value: "pending", label: "Awaiting customer" },
  { value: "closed", label: "Closed" },
];

export const CHAT_AVAILABILITY_OPTIONS: {
  value: ChatAvailabilityMode;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  { value: "hours", label: "Business hours", description: "Online during your opening hours.", icon: Clock },
  { value: "staff_online", label: "When someone's in", description: "Online while a teammate has Messages open.", icon: Users },
  { value: "always", label: "Always", description: "Always shown as online.", icon: Globe },
];

// Monday first, as Australian stores list their hours; values match getDay().
export const CHAT_WEEKDAYS: { day: number; label: string }[] = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
  { day: 6, label: "Saturday" },
  { day: 0, label: "Sunday" },
];

export const CHAT_TIMEZONE_OPTIONS = [
  "Australia/Sydney",
  "Australia/Melbourne",
  "Australia/Brisbane",
  "Australia/Adelaide",
  "Australia/Darwin",
  "Australia/Perth",
  "Australia/Hobart",
].map((tz) => ({ value: tz, label: tz.replace("Australia/", "").replace("_", " ") }));
