import { useMemo, useState } from "react";
import { Bar, ComposedChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipContentProps } from "recharts";
import { ChartTooltipCard } from "@/components/ui/ChartTooltipCard";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { DashboardSectionLabel } from "@/components/dashboard/DashboardSectionLabel";
import { DashboardStatTile } from "@/components/dashboard/DashboardStatTile";
import { formatCurrencyFromCents } from "@/utils/format";
import { cn } from "@/utils/cn";
import type { OrderCountPoint, OrderVolumeMetric, OrderVolumePoint } from "@/types/dashboard";
import { SegmentedControl, type SegmentedOption } from "@/components/ui/SegmentedControl";

const METRIC_TABS: SegmentedOption<OrderVolumeMetric>[] = [
  { value: "orders", label: "Orders" },
  { value: "revenueCents", label: "Revenue" },
  { value: "items", label: "Items" },
];
const COUNT_TABS = METRIC_TABS.filter((t) => t.value !== "revenueCents");

type ChartPoint = OrderCountPoint & Partial<Pick<OrderVolumePoint, "revenueCents">>;

interface OrderVolumeChartProps {
  points: ChartPoint[];
  loading?: boolean;
  // Off for roles without the revenue widget; the API sends no money either.
  showRevenue: boolean;
}

function formatDateLabel(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("en-AU", { month: "short", day: "numeric" });
}

function renderTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as ChartPoint;
  return (
    <ChartTooltipCard
      title={formatDateLabel(point.date)}
      rows={[
        { label: "Orders", value: point.orders },
        ...(point.revenueCents === undefined
          ? []
          : [{ label: "Revenue", value: formatCurrencyFromCents(point.revenueCents) }]),
        { label: "Items", value: point.items },
      ]}
    />
  );
}

export function OrderVolumeChart({ points, loading, showRevenue }: OrderVolumeChartProps) {
  const [metric, setMetric] = useState<OrderVolumeMetric>("orders");

  const data = useMemo(() => points.map((p) => ({ ...p, label: formatDateLabel(p.date) })), [points]);

  const totals = useMemo(
    () =>
      points.reduce(
        (acc, p) => ({
          orders: acc.orders + p.orders,
          revenueCents: acc.revenueCents + (p.revenueCents ?? 0),
          items: acc.items + p.items,
        }),
        { orders: 0, revenueCents: 0, items: 0 },
      ),
    [points],
  );

  // Revenue is the background bar; selected metric is the line (bar-only if so).
  const showTrendLine = metric !== "revenueCents";

  // Squash bar domain (4x max) under the line only when a line is drawn.
  const revenueDomainMultiplier = showTrendLine ? 4 : 1.15;

  return (
    <Card className="p-4 shadow-card transition-shadow duration-300 hover:shadow-md sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <DashboardSectionLabel badge="Daily Cycle" description="Daily orders dispatch and fulfillment velocity">
            Order Volume &amp; Fulfillment
          </DashboardSectionLabel>
        </div>
        <SegmentedControl size="sm" ariaLabel="Order metric" options={showRevenue ? METRIC_TABS : COUNT_TABS} value={metric} onChange={setMetric} className="shrink-0" />
      </div>

      <div className="mt-4 h-64 w-full">
        {loading ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "var(--color-fg)", opacity: 0.45 }}
              />
              <YAxis yAxisId="revenue" hide domain={[0, (max: number) => max * revenueDomainMultiplier]} />
              <YAxis yAxisId="metric" orientation="right" hide domain={[0, (max: number) => max * 1.2]} />
              <Tooltip cursor={{ fill: "var(--color-border)", opacity: 0.3 }} content={renderTooltip} />
              {showRevenue && (
                <Bar
                  yAxisId="revenue"
                  dataKey="revenueCents"
                  name="Revenue"
                  fill="var(--color-accent)"
                  fillOpacity={0.16}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
              )}
              {showTrendLine && (
                <Line
                  yAxisId="metric"
                  type="monotone"
                  dataKey={metric}
                  name={metric === "orders" ? "Orders" : "Items"}
                  stroke="var(--color-accent)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "var(--color-accent)", stroke: "var(--color-card)", strokeWidth: 1.5 }}
                  activeDot={{ r: 6 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className={cn("mt-4 grid gap-3 border-t border-border pt-4", showRevenue ? "grid-cols-3" : "grid-cols-2")}>
        <DashboardStatTile variant="soft" loading={loading} label="Total Orders" value={totals.orders} />
        {showRevenue && (
          <DashboardStatTile
            variant="soft"
            loading={loading}
            label="Total Revenue"
            value={<span className="text-ok">{formatCurrencyFromCents(totals.revenueCents)}</span>}
          />
        )}
        <DashboardStatTile
          variant="soft"
          loading={loading}
          label="Shipped Items"
          value={<span className="text-accent">{totals.items}</span>}
        />
      </div>
    </Card>
  );
}
