import type { ComponentProps } from "react";
import { useNavigate } from "react-router-dom";
import { MetricCard, type MetricCardTone } from "@/components/dashboard/MetricCard";
import { DASHBOARD_WIDGETS } from "@/config/dashboardWidgets";
import { formatCurrency, formatCurrencyFromCents, pluralize } from "@/utils/format";
import type { DashboardInsights, DashboardStats, DashboardWidgetKey } from "@/types/dashboard";

// Below this, enough listings fail to sync to be worth a look.
const HEALTHY_SYNC_PCT = 90;

type StatProps = Pick<ComponentProps<typeof MetricCard>, "value" | "badge" | "subLabel" | "tone"> & { href?: string };

const formatChange = (pct: number) => `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
const trendTone = (pct: number | null): MetricCardTone => (pct !== null && pct < 0 ? "danger" : "accent");
const trend = (pct: number | null) => ({
  badge: pct === null ? undefined : formatChange(pct),
  subLabel: pct === null ? "No earlier period to compare" : "vs previous period",
  tone: trendTone(pct),
});

const STATS: Partial<Record<DashboardWidgetKey, (stats: DashboardStats) => StatProps>> = {
  inventory_value: (s) => ({
    value: formatCurrency(s.totalInventoryValue),
    badge: s.inventoryValueChangePct === null ? undefined : formatChange(s.inventoryValueChangePct),
    subLabel: "Across all locations",
    tone: trendTone(s.inventoryValueChangePct),
    href: "/inventory",
  }),
  low_stock: (s) => ({
    value: s.lowStockCount,
    badge: s.outOfStockCount > 0 ? `${s.outOfStockCount} critical` : "Stable",
    subLabel: s.outOfStockCount > 0 ? "Restock required urgently" : "All stock levels healthy",
    tone: s.outOfStockCount > 0 ? "danger" : "ok",
    href: `/products?stock=${s.outOfStockCount > 0 ? "out_of_stock" : "low_stock"}`,
  }),
  pending_orders: (s) => ({
    value: s.pendingOrdersCount,
    badge: s.pendingOrdersCount > 0 ? `Avg ${s.pendingOrdersAvgAgeHours.toFixed(1)}h` : "Settled",
    subLabel: s.pendingOrdersCount > 0 ? "Awaiting payment" : "All orders settled",
    tone: s.pendingOrdersCount > 0 ? "warn" : "ok",
    href: "/orders?fulfillment_status=pending",
  }),
  sync_stability: (s) => {
    const pct = s.syncStabilityPct;
    const healthy = pct === null || pct >= HEALTHY_SYNC_PCT;
    return {
      value: pct === null ? "—" : `${pct}%`,
      badge: pct === null ? "No syncs yet" : healthy ? "Healthy" : "Attention",
      subLabel: `${s.channelsOperational}/${s.channelsTotal} channels operational`,
      tone: healthy ? "ok" : "danger",
      href: "/channel-sync",
    };
  },
};

const INSIGHTS: Partial<Record<DashboardWidgetKey, (insights: DashboardInsights) => StatProps | undefined>> = {
  sales_today: ({ sales_today: s }) =>
    s && {
      value: formatCurrencyFromCents(s.revenue_cents),
      badge: pluralize(s.orders, "order"),
      subLabel: `Yesterday ${formatCurrencyFromCents(s.yesterday_cents)}`,
      href: "/orders",
    },
  unpaid_invoices: ({ unpaid_invoices: s }) =>
    s && {
      value: formatCurrencyFromCents(s.owing_cents),
      badge: s.overdue > 0 ? `${s.overdue} overdue` : s.invoices > 0 ? "None overdue" : "All paid",
      subLabel: pluralize(s.invoices, "unpaid invoice"),
      tone: s.overdue > 0 ? "danger" : s.invoices > 0 ? "warn" : "ok",
      href: "/orders",
    },
  gross_profit: ({ gross_profit: s }) => s && { value: formatCurrencyFromCents(s.value_cents), ...trend(s.change_pct) },
  avg_order_value: ({ avg_order_value: s }) => s && { value: formatCurrencyFromCents(s.value_cents), ...trend(s.change_pct) },
  refunds: ({ refunds: s }) =>
    s && {
      value: formatCurrencyFromCents(s.amount_cents),
      subLabel: s.count > 0 ? `${pluralize(s.count, "refund")} in this period` : "None in this period",
      tone: s.count > 0 ? "warn" : "ok",
    },
  new_customers: ({ new_customers: s }) => s && { value: s.count, ...trend(s.change_pct), href: "/customers" },
};

interface DashboardStatWidgetProps {
  widget: DashboardWidgetKey;
  stats?: DashboardStats;
  insights?: DashboardInsights;
  failed?: boolean;
}

/** One headline figure from either endpoint, as a MetricCard. */
export function DashboardStatWidget({ widget, stats, insights, failed }: DashboardStatWidgetProps) {
  const navigate = useNavigate();
  const { label, icon: Icon } = DASHBOARD_WIDGETS[widget];
  const { href, ...figures } = (stats && STATS[widget]?.(stats)) ||
    (insights && INSIGHTS[widget]?.(insights)) || { value: "—", href: undefined, subLabel: "Couldn't load this figure" };

  return (
    <MetricCard
      {...figures}
      label={label}
      icon={<Icon className="h-4 w-4" />}
      loading={!failed && figures.value === "—" && figures.badge === undefined}
      phoneCompact
      onClick={href ? () => navigate(href) : undefined}
    />
  );
}
