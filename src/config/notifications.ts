import { PERMISSIONS, type Permission } from "@/config/permissions";
import type { PushDeviceStatus } from "@/types/push";
import type { NotificationCategory, NotificationEvent, NotificationTab, NotificationType } from "@/types/notification";

export const NOTIFICATION_TABS: { value: NotificationTab; label: string; permission?: Permission }[] = [
  { value: "all", label: "All" },
  { value: "orders", label: "Orders", permission: PERMISSIONS.orders.view },
  { value: "invoices", label: "Invoices", permission: PERMISSIONS.orders.view },
  { value: "messages", label: "Messages", permission: PERMISSIONS.messages.view },
];

export const NOTIFICATION_PAGE_SIZE = 10;

// `permission`: hidden from people who could never receive it.
export const NOTIFICATION_EVENT_OPTIONS: {
  event: NotificationEvent;
  label: string;
  description: string;
  permission?: Permission;
}[] = [
  {
    event: "storefront_orders",
    label: "Storefront orders",
    description: "A new website order has been placed and paid.",
    permission: PERMISSIONS.orders.view,
  },
  {
    event: "ebay_orders",
    label: "eBay orders",
    description: "An eBay order has been imported.",
    permission: PERMISSIONS.orders.view,
  },
  {
    event: "in_store_orders",
    label: "In-store orders",
    description: "A teammate created an in-store order.",
    permission: PERMISSIONS.orders.view,
  },
  {
    event: "payments_received",
    label: "Payments received",
    description: "A customer paid an order through its payment link, in full or in part.",
    permission: PERMISSIONS.orders.view,
  },
  {
    event: "payment_reviews",
    label: "Payments to review",
    description: "Money was taken but doesn't match the order, so someone needs to check it.",
    permission: PERMISSIONS.payments.view,
  },
  {
    event: "overdue_invoices",
    label: "Overdue invoices",
    description: "A business account invoice is past its due date and still owing.",
    permission: PERMISSIONS.orders.view,
  },
  {
    event: "chat_messages",
    label: "Website chats",
    description: "A shopper sent a message, or a chat was assigned to you.",
    permission: PERMISSIONS.messages.view,
  },
];

// Mirrors server NOTIFICATION_CATEGORY_TYPES: which tab a type belongs to.
export const NOTIFICATION_TYPE_CATEGORY: Record<NotificationType, NotificationCategory> = {
  "order.new": "orders",
  "order.paid": "orders",
  "payment.review": "orders",
  "order.overdue": "invoices",
  "chat.new": "messages",
};

// Why push can't be switched on here; a status left out needs no hint.
export const PUSH_STATUS_HINT: Partial<Record<PushDeviceStatus, string>> = {
  "needs-install": "On iPhone and iPad, tap Share, then Add to Home Screen, and open the app from there first.",
  unsupported: "This browser doesn't support push notifications. Try Chrome, Edge, Firefox or Safari.",
  unavailable: "Push notifications aren't set up on this server yet.",
  "not-ready": "Push notifications couldn't start in this browser. Reload the page, or try a normal (not private) window.",
  blocked: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload.",
};

// Every server category, derived so a new tab needs no second list.
export const NOTIFICATION_CATEGORIES = [...new Set(Object.values(NOTIFICATION_TYPE_CATEGORY))];
