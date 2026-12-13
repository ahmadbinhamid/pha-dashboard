import type { PaginatedData } from "@/lib/api/base";
import type { OrderChannel } from "@/types/orders";

// Mirrors server NOTIFICATION_TYPE.
export type NotificationType = "order.new" | "order.paid" | "order.overdue" | "payment.review" | "chat.new";

// Bell tabs; "all" is the unfiltered feed, not a server category.
export type NotificationCategory = "orders" | "invoices" | "messages";
export type NotificationTab = "all" | NotificationCategory;

// Mirrors server NOTIFICATION_EVENT: what a user can opt out of.
export type NotificationEvent =
  | "storefront_orders"
  | "ebay_orders"
  | "in_store_orders"
  | "payments_received"
  | "payment_reviews"
  | "overdue_invoices"
  | "chat_messages";

export interface OrderNotificationData {
  order_id: string;
  order_number: string;
  channel: OrderChannel;
  total: number;
  customer_name: string | null;
}

export interface OrderPaidNotificationData extends OrderNotificationData {
  // Cents; amount_due is what is still owing after this payment.
  amount_paid: number;
  amount_due: number;
}

export interface PaymentReviewNotificationData extends OrderNotificationData {
  payment_id: string;
}

export interface ChatNotificationData {
  conversation_id: string;
}

interface NotificationBase {
  _id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  message: string;
  read_at: string | null;
  created_at: string;
}

export type AppNotification =
  | (NotificationBase & { type: "order.new" | "order.overdue"; data: OrderNotificationData })
  | (NotificationBase & { type: "order.paid"; data: OrderPaidNotificationData })
  | (NotificationBase & { type: "payment.review"; data: PaymentReviewNotificationData })
  | (NotificationBase & { type: "chat.new"; data: ChatNotificationData });

export interface NotificationListParams {
  page?: number;
  limit?: number;
  category?: NotificationCategory;
}

export type NotificationListResponse = PaginatedData<AppNotification> & {
  unread_count: number;
  unread_by_category: Record<NotificationCategory, number>;
};

export interface NotificationPreferences {
  events: Record<NotificationEvent, boolean>;
  show_toasts: boolean;
}

// PUT /notification/preferences: only the keys sent are changed.
export interface NotificationPreferencesUpdate {
  events?: Partial<Record<NotificationEvent, boolean>>;
  show_toasts?: boolean;
}
