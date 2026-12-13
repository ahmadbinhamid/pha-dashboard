import { PERMISSIONS, type Permission } from "@/config/permissions";
import type { NotificationCategory, NotificationEvent, NotificationTab, NotificationType } from "@/types/notification";

export const NOTIFICATION_TABS: { value: NotificationTab; label: string; permission?: Permission }[] = [
  { value: "all", label: "All" },
  { value: "orders", label: "Orders" },
  { value: "invoices", label: "Invoices" },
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
  { event: "storefront_orders", label: "Storefront orders", description: "A website order has been paid." },
  { event: "ebay_orders", label: "eBay orders", description: "An eBay order has been imported." },
  { event: "in_store_orders", label: "In-store orders", description: "A teammate created an in-store order." },
  {
    event: "overdue_invoices",
    label: "Overdue invoices",
    description: "A business account invoice is past its due date and still owing.",
  },
  {
    event: "chat_messages",
    label: "Website chats",
    description: "A shopper started a chat, wrote again, or a chat was assigned to you.",
    permission: PERMISSIONS.messages.view,
  },
];

// Mirrors server NOTIFICATION_CATEGORY_TYPES: which tab a type belongs to.
export const NOTIFICATION_TYPE_CATEGORY: Record<NotificationType, NotificationCategory> = {
  "order.new": "orders",
  "order.overdue": "invoices",
  "chat.new": "messages",
};

// Every server category, derived so a new tab needs no second list.
export const NOTIFICATION_CATEGORIES = [...new Set(Object.values(NOTIFICATION_TYPE_CATEGORY))];
