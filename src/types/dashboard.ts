// Holds only the figures for the widgets this role can see.
export interface DashboardStats {
  totalInventoryValue: number; // dollars
  // % change in inventory value over 7 days; null with no baseline.
  inventoryValueChangePct: number | null;
  lowStockCount: number;
  outOfStockCount: number;
  pendingOrdersCount: number;
  pendingOrdersAvgAgeHours: number;
  // Successful / (successful + failed) listings; null when none has settled.
  syncStabilityPct: number | null;
  channelsOperational: number;
  channelsTotal: number;
}

export interface OrderCountPoint {
  date: string; // yyyy-mm-dd
  orders: number;
  items: number;
}

export interface OrderVolumePoint extends OrderCountPoint {
  // This and byChannel are absent for roles without the revenue widget.
  revenueCents: number;
  // Keyed by the ORDER_CHANNEL values present in this tenant's orders.
  byChannel: Record<string, number>;
}

export interface OrderVolumeResponse {
  points: OrderVolumePoint[];
  // Revenue for the same-length window before `points` (vs prior period).
  previousPeriodRevenueCents: number;
}

export type OrderVolumeMetric = "orders" | "revenueCents" | "items";

// Preset days or an explicit from/to range; from/to wins when both are set.
export interface OrderVolumeParams {
  days?: number;
  from?: string;
  to?: string;
}

// "not_connected" is a real integrated channel with no activity yet.
export type ChannelStatus = "operational" | "attention" | "not_connected";

export interface ChannelHealth {
  key: string;
  name: string;
  status: ChannelStatus;
  lastSyncedAt: string | null;
  detail?: string;
  listingsSynced?: number; // synced + out_of_stock (successful pushes)
  listingsFailed?: number; // error + price_locked, as on the Channel sync page
  listingsTotal?: number;
}

export type ActivityEventType = "order" | "stock";

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  title: string;
  description: string;
  // Stock events only: the adjusted SKU, shown on its own line.
  sku?: string | null;
  timestamp: string;
  tags: string[];
}

export interface CriticalStockItem {
  inventoryId: string;
  productId: string;
  sku: string;
  name: string;
  category: string | null;
  stockCount: number;
}

export interface ActivityLogPage {
  items: ActivityEvent[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ActivityAnalyticsPoint {
  date: string; // yyyy-mm-dd
  orders: number;
  stock: number;
}

export interface ActivityAnalytics {
  totalEvents: number;
  orderEvents: number;
  stockEvents: number;
  dailyTrend: ActivityAnalyticsPoint[];
}

export type WidgetSize = "quarter" | "third" | "half" | "wide" | "full";

// Widgets fed by /dashboard/insights; the rest have their own endpoints.
export interface DashboardInsights {
  sales_today?: { revenue_cents: number; orders: number; yesterday_cents: number };
  avg_order_value?: { value_cents: number; change_pct: number | null };
  gross_profit?: { value_cents: number; change_pct: number | null };
  unpaid_invoices?: { owing_cents: number; invoices: number; overdue: number };
  refunds?: { amount_cents: number; count: number };
  new_customers?: { count: number; change_pct: number | null };
  sales_by_person?: RankedList;
  sales_by_channel?: RankedList;
  sales_by_category?: RankedList;
  top_products?: RankedList;
  top_customers?: RankedList;
  slow_stock?: RankedList;
}

export interface RankedList {
  items: RankedListItem[];
  total_rows: number;
}

export interface RankedListItem {
  label: string;
  caption: string;
  amount_cents: number;
  share_pct: number;
}

export type InsightWidgetKey = keyof DashboardInsights;

export type DashboardWidgetKey =
  | InsightWidgetKey
  | "inventory_value"
  | "low_stock"
  | "pending_orders"
  | "sync_stability"
  | "revenue"
  | "order_volume"
  | "channels"
  | "activity"
  | "critical_stock";

export interface PlacedWidget {
  key: DashboardWidgetKey;
  size: WidgetSize;
}

// Order is position; `hidden` is what the person took off.
export interface DashboardLayout {
  widgets: PlacedWidget[];
  hidden: DashboardWidgetKey[];
}
