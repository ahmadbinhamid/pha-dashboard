import {
  Activity,
  AlertTriangle,
  BarChart3,
  Boxes,
  Clock,
  DollarSign,
  Hourglass,
  Layers,
  LineChart,
  Radio,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  Store,
  Trophy,
  Undo2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Waypoints,
} from "lucide-react";
import { PERMISSIONS, type Permission } from "@/config/permissions";
import type { DashboardWidgetKey, InsightWidgetKey, PlacedWidget, WidgetSize } from "@/types/dashboard";

const WIDGET = PERMISSIONS.dashboard;

// Out of 12 columns on wide screens.
export const WIDGET_SPAN: Record<WidgetSize, number> = { quarter: 3, third: 4, half: 6, wide: 8, full: 12 };

export const WIDGET_SIZE_LABEL: Record<WidgetSize, string> = {
  quarter: "Small",
  third: "Medium",
  half: "Half width",
  wide: "Wide",
  full: "Full width",
};

const STAT_SIZES: WidgetSize[] = ["quarter", "third", "half"];
const CARD_SIZES: WidgetSize[] = ["third", "half", "wide", "full"];
const CHART_SIZES: WidgetSize[] = ["half", "wide", "full"];

export interface DashboardWidgetDef {
  label: string;
  description: string;
  icon: typeof Activity;
  permission: Permission;
  sizes: WidgetSize[];
  // One headline figure: two sit side by side on phones.
  stat?: boolean;
  // Follows the date range picked at the top.
  ranged?: boolean;
}

const stat = { sizes: STAT_SIZES, stat: true };

export const DASHBOARD_WIDGETS: Record<DashboardWidgetKey, DashboardWidgetDef> = {
  sales_today: { ...stat, label: "Today's Sales", description: "Revenue and orders so far today", icon: DollarSign, permission: WIDGET.salesToday },
  unpaid_invoices: { ...stat, label: "Money Owed", description: "Unpaid invoices and how many are overdue", icon: Receipt, permission: WIDGET.unpaidInvoices },
  gross_profit: { ...stat, label: "Gross Profit", description: "Sales less the cost of parts", icon: Wallet, permission: WIDGET.grossProfit, ranged: true },
  pending_orders: { ...stat, label: "Pending Orders", description: "Orders awaiting payment and how old they are", icon: Clock, permission: WIDGET.pendingOrders },
  inventory_value: { ...stat, label: "Total Inventory Value", description: "Retail value of stock on hand", icon: Boxes, permission: WIDGET.inventoryValue },
  low_stock: { ...stat, label: "Low Stock Items", description: "Items at or below your threshold", icon: AlertTriangle, permission: WIDGET.lowStock },
  sync_stability: { ...stat, label: "Sync Stability", description: "How many channel listings synced", icon: Radio, permission: WIDGET.syncStability },
  refunds: { ...stat, label: "Refunds", description: "Money refunded in the period", icon: Undo2, permission: WIDGET.refunds, ranged: true },
  avg_order_value: { ...stat, label: "Average Order Value", description: "What a typical order is worth", icon: ShoppingBag, permission: WIDGET.avgOrderValue, ranged: true },
  new_customers: { ...stat, label: "New Customers", description: "Customers added in the period", icon: UserPlus, permission: WIDGET.newCustomers, ranged: true },
  revenue: { label: "Revenue Trends", description: "Revenue per day, in total or by channel", icon: LineChart, permission: WIDGET.revenue, sizes: CHART_SIZES, ranged: true },
  order_volume: { label: "Order Volume", description: "Orders and items per day", icon: BarChart3, permission: WIDGET.orderVolume, sizes: CHART_SIZES, ranged: true },
  channels: { label: "Sales Channels", description: "Whether each channel is connected and syncing", icon: Waypoints, permission: WIDGET.channels, sizes: CARD_SIZES },
  sales_by_person: { label: "Sales by Salesperson", description: "Who on your team sold the most", icon: UserCheck, permission: WIDGET.salesByPerson, sizes: CARD_SIZES, ranged: true },
  top_products: { label: "Best Sellers", description: "Parts that earned the most", icon: Trophy, permission: WIDGET.topProducts, sizes: CARD_SIZES, ranged: true },
  top_customers: { label: "Top Customers", description: "Who spent the most", icon: Users, permission: WIDGET.topCustomers, sizes: CARD_SIZES, ranged: true },
  sales_by_channel: { label: "Sales by Channel", description: "In-store, storefront and eBay compared", icon: Store, permission: WIDGET.salesByChannel, sizes: CARD_SIZES, ranged: true },
  sales_by_category: { label: "Sales by Category", description: "Which categories earn the most", icon: Layers, permission: WIDGET.salesByCategory, sizes: CARD_SIZES, ranged: true },
  slow_stock: { label: "Slow-Moving Stock", description: "Money tied up in parts with no sale in 90 days", icon: Hourglass, permission: WIDGET.slowStock, sizes: CARD_SIZES },
  activity: { label: "Recent Activity", description: "Latest orders and stock changes", icon: Activity, permission: WIDGET.activity, sizes: CARD_SIZES },
  critical_stock: { label: "Low Stock Alert", description: "Parts to reorder now", icon: ShieldAlert, permission: WIDGET.criticalStock, sizes: CARD_SIZES },
};

// What everyone sees until they customise, in reading order.
export const DEFAULT_WIDGETS: PlacedWidget[] = [
  { key: "sales_today", size: "quarter" },
  { key: "unpaid_invoices", size: "quarter" },
  { key: "gross_profit", size: "quarter" },
  { key: "pending_orders", size: "quarter" },
  { key: "revenue", size: "full" },
  { key: "inventory_value", size: "quarter" },
  { key: "low_stock", size: "quarter" },
  { key: "sync_stability", size: "quarter" },
  { key: "refunds", size: "quarter" },
  { key: "order_volume", size: "wide" },
  { key: "channels", size: "third" },
  { key: "sales_by_person", size: "third" },
  { key: "top_products", size: "third" },
  { key: "top_customers", size: "third" },
  { key: "activity", size: "half" },
  { key: "critical_stock", size: "half" },
];

// Off until added; size is what each starts at.
export const OPTIONAL_WIDGETS: PlacedWidget[] = [
  { key: "avg_order_value", size: "quarter" },
  { key: "new_customers", size: "quarter" },
  { key: "sales_by_channel", size: "third" },
  { key: "sales_by_category", size: "third" },
  { key: "slow_stock", size: "third" },
];

export const INSIGHT_WIDGETS: InsightWidgetKey[] = [
  "sales_today",
  "avg_order_value",
  "gross_profit",
  "unpaid_invoices",
  "refunds",
  "new_customers",
  "sales_by_person",
  "sales_by_channel",
  "sales_by_category",
  "top_products",
  "top_customers",
  "slow_stock",
];

export const STAT_ENDPOINT_WIDGETS: DashboardWidgetKey[] = ["inventory_value", "low_stock", "pending_orders", "sync_stability"];
