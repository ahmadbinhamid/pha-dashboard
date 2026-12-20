// Response shapes for /reports/*, mirroring reports.service.js; money in cents.

import type { DigestFrequency } from "./inventory";

export interface ReportsDateRangeParams {
  days?: number;
  from?: string;
  to?: string;
}

export interface ReportsSummary {
  range: { from: string; to: string; days: number };
  revenueCents: number;
  revenueChangePct: number | null;
  orders: number;
  ordersChangePct: number | null;
  itemsSold: number;
  itemsSoldChangePct: number | null;
  avgOrderValueCents: number;
  avgOrderValueChangePct: number | null;
  grossProfitCents: number;
  grossProfitChangePct: number | null;
  // Custom-line revenue left out of gross profit (it has no cost basis).
  excludedCustomRevenueCents: number;
  // One entry per day in `range` — feeds each metric card's sparkline.
  dailyRevenueCents: number[];
  dailyOrders: number[];
  dailyItemsSold: number[];
  dailyGrossProfitCents: number[];
}

export interface RevenueByChannelRow {
  channel: string;
  revenueCents: number;
  pct: number;
}

export interface TopCategoryRow {
  categoryId: string | null;
  name: string;
  revenueCents: number;
  pct: number;
}

export interface SalesPerformanceRow {
  channel: string;
  revenueCents: number;
  orders: number;
  itemsSold: number;
  avgOrderValueCents: number;
  grossProfitCents: number;
  excludedCustomRevenueCents: number;
  trendPct: number | null;
}

export interface InventoryTurnoverPoint {
  date: string; // yyyy-mm-dd
  unitsMoved: number;
  cogsCents: number;
  turnoverRate: number;
  daysOfInventory: number;
  // Keyed by category name — only categories with orders in the window appear.
  categoryRates: Record<string, number>;
}

export interface InventoryTurnoverCategoryRanking {
  name: string;
  turnoverRate: number;
  daysOfInventory: number;
}

export interface InventoryTurnoverResponse {
  points: InventoryTurnoverPoint[];
  categoryRanking: InventoryTurnoverCategoryRanking[];
  summary: {
    avgTurnoverRate: number;
    avgDaysOfInventory: number;
    fastestCategory: InventoryTurnoverCategoryRanking | null;
    totalUnitsMoved: number;
    inventoryValueCents: number;
  };
}

export type ReportKey =
  | "sales_by_day"
  | "sales_by_person"
  | "sales_by_channel"
  | "top_products"
  | "sales_by_category"
  | "top_customers"
  | "orders"
  | "payments"
  | "refunds"
  | "unpaid_invoices"
  | "low_stock"
  | "slow_stock";

export type ReportFormat = "pdf" | "xlsx";

// Money is cents and percent is out of 100.
export type ReportColumnType = "text" | "date" | "number" | "money" | "percent";

export type ReportCellValue = string | number | null | undefined;

export interface ReportColumn {
  key: string;
  label: string;
  type: ReportColumnType;
}

export interface ReportDetail {
  range: { from: string; to: string };
  key: ReportKey;
  title: string;
  description: string;
  // A snapshot of right now, so the date range doesn't apply.
  current: boolean;
  columns: ReportColumn[];
  rows: Record<string, ReportCellValue>[];
  totals: Record<string, ReportCellValue> | null;
  total_rows: number;
}

export interface ReportScheduleInput {
  name: string;
  reports: ReportKey[];
  formats: ReportFormat[];
  recipients: string[];
  frequency: DigestFrequency;
  weekday: number;
  month_day: number;
  send_time: string;
  is_active: boolean;
}

export interface ReportSchedule extends ReportScheduleInput {
  _id: string;
  next_run_at: string | null;
  last_run_at: string | null;
  last_status: "sent" | "failed" | null;
  last_error: string | null;
}
