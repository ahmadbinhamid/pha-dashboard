import type { ReportFormat, ReportKey } from "@/types/reports";

// Mirrors server constants/report.constants.js.
export const REPORT_SCHEDULE_LIMIT = 20;
export const REPORT_RECIPIENTS_MAX = 10;
export const REPORT_SCHEDULE_NAME_MAX = 80;

interface ReportOption {
  value: ReportKey;
  label: string;
  hint: string;
}

// Titles match the server's, which head the PDF and the email.
export const REPORT_GROUPS: { label: string; reports: ReportOption[] }[] = [
  {
    label: "Sales",
    reports: [
      { value: "sales_by_day", label: "Sales by day", hint: "Orders, GST, revenue and profit per day" },
      { value: "sales_by_person", label: "Sales by salesperson", hint: "Who made each in-store sale" },
      { value: "sales_by_channel", label: "Sales by channel", hint: "In-store, storefront and eBay" },
      { value: "top_products", label: "Best sellers", hint: "Parts that earned the most" },
      { value: "sales_by_category", label: "Sales by category", hint: "What each category earned" },
      { value: "top_customers", label: "Top customers", hint: "Who spent the most" },
      { value: "orders", label: "Order list", hint: "Every order in the period" },
    ],
  },
  {
    label: "Money",
    reports: [
      { value: "payments", label: "Payments received", hint: "Money in, by payment method" },
      { value: "refunds", label: "Refunds", hint: "Money returned" },
      { value: "unpaid_invoices", label: "Money owed", hint: "Invoices still unpaid right now" },
    ],
  },
  {
    label: "Stock",
    reports: [
      { value: "low_stock", label: "Low and out of stock", hint: "What to reorder now" },
      { value: "slow_stock", label: "Slow-moving stock", hint: "No sale in 90 days" },
    ],
  },
];

export const REPORT_OPTIONS = REPORT_GROUPS.flatMap((group) => group.reports);
export const REPORT_KEYS = REPORT_OPTIONS.map((r) => r.value);
export const REPORT_LABEL = Object.fromEntries(REPORT_OPTIONS.map((r) => [r.value, r.label])) as Record<ReportKey, string>;

export const REPORT_FORMAT_OPTIONS: { value: ReportFormat; label: string }[] = [
  { value: "pdf", label: "PDF" },
  { value: "xlsx", label: "Excel" },
];

// What a new schedule starts with: the weekly summary most shops want.
export const DEFAULT_SCHEDULE_REPORTS: ReportKey[] = ["sales_by_day", "sales_by_person", "top_products", "unpaid_invoices"];

export type ReportsTab = "overview" | "detail" | "scheduled";

export const REPORTS_TABS: { value: ReportsTab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "detail", label: "Detailed reports" },
  { value: "scheduled", label: "Scheduled emails" },
];

/** Link to a full report, keeping the dates in the current URL. */
export function reportDetailPath(report: ReportKey, search = "") {
  const current = new URLSearchParams(search);
  const next = new URLSearchParams({ tab: "detail", report });
  for (const key of ["from", "to"]) {
    const value = current.get(key);
    if (value) next.set(key, value);
  }
  return `/reports?${next}`;
}
