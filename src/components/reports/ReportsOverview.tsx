import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart2, DollarSign, Lightbulb, Package, ShoppingCart, TrendingUp } from "lucide-react";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Card } from "@/components/ui/Card";
import { DashboardSectionLabel } from "@/components/dashboard/DashboardSectionLabel";
import { ReportsMetricCard } from "@/components/reports/ReportsMetricCard";
import { RevenueOverviewChart } from "@/components/reports/RevenueOverviewChart";
import { InventoryTurnoverCard } from "@/components/reports/InventoryTurnoverCard";
import { RevenueByChannelCard } from "@/components/reports/RevenueByChannelCard";
import { TopCategoriesCard } from "@/components/reports/TopCategoriesCard";
import { SalesPerformanceTable } from "@/components/reports/SalesPerformanceTable";
import { InventoryInsightsCard } from "@/components/reports/InventoryInsightsCard";
import { getDashboardStats, getOrderVolume } from "@/lib/api/dashboard";
import {
  getInventoryTurnover,
  getReportsSummary,
  getRevenueByChannel,
  getSalesPerformance,
  getTopCategories,
} from "@/lib/api/reports";
import { PAGE_REFETCH_MS } from "@/config/refresh";
import { formatCurrencyFromCents } from "@/utils/format";
import { formatDateRangeLabel, type DateRangeValue } from "@/utils/dateRange";
import { MetricGrid } from "@/components/dashboard/MetricGrid";

/** The charts and headline cards for the chosen dates. */
export function ReportsOverview({ range }: { range: DateRangeValue }) {
  const rangeParams = { from: range.from, to: range.to };

  const { data: summaryRes, isLoading: summaryLoading } = useQuery({
    queryKey: ["reports", "summary", range],
    queryFn: () => getReportsSummary(rangeParams),
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: volumeRes, isLoading: volumeLoading } = useQuery({
    queryKey: ["reports", "revenue-overview", range],
    queryFn: () => getOrderVolume(rangeParams),
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: channelRes, isLoading: channelLoading } = useQuery({
    queryKey: ["reports", "revenue-by-channel", range],
    queryFn: () => getRevenueByChannel(rangeParams),
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: categoriesRes, isLoading: categoriesLoading } = useQuery({
    queryKey: ["reports", "top-categories", range],
    queryFn: () => getTopCategories({ ...rangeParams, limit: 6 }),
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: performanceRes, isLoading: performanceLoading } = useQuery({
    queryKey: ["reports", "sales-performance", range],
    queryFn: () => getSalesPerformance(rangeParams),
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: statsRes, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: getDashboardStats,
    refetchInterval: PAGE_REFETCH_MS,
  });

  // Same {from, to} as the cards above, so past ranges show the same window.
  const { data: turnoverRes, isLoading: turnoverLoading, isError: turnoverFailed } = useQuery({
    queryKey: ["reports", "inventory-turnover", range],
    queryFn: () => getInventoryTurnover(rangeParams),
    refetchInterval: PAGE_REFETCH_MS,
  });

  const summary = summaryRes?.data;
  const channelRows = channelRes?.data ?? [];
  const categoryRows = categoriesRes?.data ?? [];
  const performanceRows = performanceRes?.data ?? [];
  const stats = statsRes?.data;
  const turnover = turnoverRes?.data;

  const rangeLabel = formatDateRangeLabel(range);

  const revenueChartData = useMemo(() => volumeRes?.data?.points ?? [], [volumeRes]);

  // Derived revenue/orders ratio; no backend field needed for this sparkline.
  const dailyAvgOrderValueCents = useMemo(() => {
    if (!summary) return [];
    return summary.dailyRevenueCents.map((cents, i) => (summary.dailyOrders[i] > 0 ? Math.round(cents / summary.dailyOrders[i]) : 0));
  }, [summary]);

  return (
    <div className="space-y-6">
      <InlineNotice variant="info" icon={Lightbulb} className="text-xs">
        Sales reports cover your selected date range; inventory figures are current stock.
        <span className="text-fg/50"> Data reflects the latest orders and inventory on record.</span>
      </InlineNotice>

      <MetricGrid columns={5}>
        <ReportsMetricCard
          label="Total Revenue"
          value={summary ? formatCurrencyFromCents(summary.revenueCents) : "—"}
          changePct={summary?.revenueChangePct ?? null}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          colorVar="var(--color-accent)"
          sparkline={summary?.dailyRevenueCents ?? []}
          loading={summaryLoading}
        />
        <ReportsMetricCard
          label="Total Orders"
          value={summary?.orders ?? "—"}
          changePct={summary?.ordersChangePct ?? null}
          icon={<ShoppingCart className="h-3.5 w-3.5" />}
          colorVar="var(--color-cat-1)"
          sparkline={summary?.dailyOrders ?? []}
          loading={summaryLoading}
        />
        <ReportsMetricCard
          label="Items Sold"
          value={summary?.itemsSold ?? "—"}
          changePct={summary?.itemsSoldChangePct ?? null}
          icon={<Package className="h-3.5 w-3.5" />}
          colorVar="var(--color-cat-6)"
          sparkline={summary?.dailyItemsSold ?? []}
          loading={summaryLoading}
        />
        <ReportsMetricCard
          label="Avg. Order Value"
          value={summary ? formatCurrencyFromCents(summary.avgOrderValueCents) : "—"}
          changePct={summary?.avgOrderValueChangePct ?? null}
          icon={<BarChart2 className="h-3.5 w-3.5" />}
          colorVar="var(--color-cat-3)"
          sparkline={dailyAvgOrderValueCents}
          loading={summaryLoading}
        />
        <ReportsMetricCard
          label="Gross Profit"
          value={summary ? formatCurrencyFromCents(summary.grossProfitCents) : "—"}
          changePct={summary?.grossProfitChangePct ?? null}
          icon={<DollarSign className="h-3.5 w-3.5" />}
          colorVar="var(--color-cat-4)"
          sparkline={summary?.dailyGrossProfitCents ?? []}
          loading={summaryLoading}
          footnote={
            summary?.excludedCustomRevenueCents
              ? `Excludes ${formatCurrencyFromCents(summary.excludedCustomRevenueCents)} custom-line revenue (no cost)`
              : undefined
          }
        />
      </MetricGrid>

      <InventoryTurnoverCard turnover={turnover} loading={turnoverLoading} error={turnoverFailed} />

      {/* Container query: sidebar width skews viewport breakpoints by ~190px. */}
      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-12">
          <Card className="flex flex-col justify-between gap-4 p-5 shadow-card transition-shadow duration-300 hover:shadow-md @3xl:col-span-7 @6xl:col-span-5">
            <div className="flex items-center justify-between">
              <DashboardSectionLabel badge={rangeLabel}>Revenue Overview</DashboardSectionLabel>
            </div>

            <RevenueOverviewChart points={revenueChartData} loading={volumeLoading} />
          </Card>

          <div className="@3xl:col-span-5 @6xl:col-span-3">
            <RevenueByChannelCard rows={channelRows} loading={channelLoading} />
          </div>

          <div className="@3xl:col-span-12 @6xl:col-span-4">
            <TopCategoriesCard rows={categoryRows} loading={categoriesLoading} />
          </div>
        </div>
      </div>

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-12">
          <div className="@3xl:col-span-7">
            <SalesPerformanceTable rows={performanceRows} loading={performanceLoading} />
          </div>

          <div className="@3xl:col-span-5">
            <InventoryInsightsCard stats={stats} turnoverRate={turnover?.summary.avgTurnoverRate} loading={statsLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}
