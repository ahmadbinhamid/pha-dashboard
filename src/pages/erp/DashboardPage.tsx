import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { RefreshControl } from "@/components/shared/RefreshControl";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RevenueTrendChart } from "@/components/dashboard/RevenueTrendChart";
import { OrderVolumeChart } from "@/components/dashboard/OrderVolumeChart";
import { ActiveChannelsCard } from "@/components/dashboard/ActiveChannelsCard";
import { RecentActivityCard } from "@/components/dashboard/RecentActivityCard";
import { CriticalStockCard } from "@/components/dashboard/CriticalStockCard";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import {
  getDashboardStats,
  getActiveChannels,
  getOrderVolume,
  getRecentActivity,
  getCriticalStock,
} from "@/lib/api/dashboard";
import { getTenantSettings } from "@/lib/api/tenantSettings";
import { formatCurrency } from "@/utils/format";
import { DEFAULT_RANGE_DAYS } from "@/config/dateRange";
import { PAGE_REFETCH_MS } from "@/config/refresh";
import { formatDateRangeLabel } from "@/utils/dateRange";
import { Boxes, AlertTriangle, Clock, LayoutDashboard, Radio } from "lucide-react";
import { MetricGrid } from "@/components/dashboard/MetricGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { PERMISSIONS } from "@/config/permissions";
import { useDateRangeParam } from "@/hooks/useDateRangeParam";
import { useMyAccess } from "@/hooks/useMyAccess";
import { cn } from "@/utils/cn";

const WIDGET = PERMISSIONS.dashboard;
const STAT_WIDGETS = [WIDGET.inventoryValue, WIDGET.lowStock, WIDGET.pendingOrders, WIDGET.syncStability] as const;

// Polls faster than PAGE_REFETCH_MS: lag here reads as "nothing is happening".
const ACTIVITY_REFETCH_MS = 30_000;

export default function DashboardPage() {
  const navigate = useNavigate();
  const { can } = useMyAccess();
  const statCount = STAT_WIDGETS.filter((w) => can(w)).length;
  const showRevenue = can(WIDGET.revenue);
  const showVolume = can(WIDGET.orderVolume);
  const showChannels = can(WIDGET.channels);
  const showActivity = can(WIDGET.activity);
  const showCriticalStock = can(WIDGET.criticalStock);
  const usesRange = showRevenue || showVolume;
  const isEmpty = !statCount && !usesRange && !showChannels && !showActivity && !showCriticalStock;
  const [orderVolumeRange, setOrderVolumeRange] = useDateRangeParam(DEFAULT_RANGE_DAYS);

  const { data: statsRes, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: getDashboardStats,
    enabled: statCount > 0,
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: channelsRes, isLoading: channelsLoading } = useQuery({
    queryKey: ["dashboard", "channels"],
    queryFn: getActiveChannels,
    enabled: showChannels,
    refetchInterval: PAGE_REFETCH_MS,
  });

  // Shared ["tenant-settings"] query key; supplies the storefront row's logo.
  const { data: tenantSettingsRes } = useQuery({
    queryKey: ["tenant-settings"],
    queryFn: getTenantSettings,
    enabled: showChannels,
  });

  // One series for Order Volume and Revenue Trends so their periods always agree.
  const { data: volumeRes, isLoading: volumeLoading } = useQuery({
    queryKey: ["dashboard", "order-volume", orderVolumeRange],
    queryFn: () => getOrderVolume(orderVolumeRange),
    enabled: usesRange,
    refetchInterval: PAGE_REFETCH_MS,
  });

  const { data: activityRes, isLoading: activityLoading } = useQuery({
    queryKey: ["dashboard", "activity"],
    queryFn: () => getRecentActivity(10),
    enabled: showActivity,
    refetchInterval: ACTIVITY_REFETCH_MS,
  });

  const { data: criticalStockRes, isLoading: criticalStockLoading } = useQuery({
    queryKey: ["dashboard", "critical-stock"],
    queryFn: () => getCriticalStock(10),
    enabled: showCriticalStock,
    refetchInterval: PAGE_REFETCH_MS,
  });

  const stats = statsRes?.data;
  const channels = channelsRes?.data ?? [];
  const volumePoints = volumeRes?.data?.points ?? [];
  const previousPeriodRevenueCents = volumeRes?.data?.previousPeriodRevenueCents;
  const rangeLabel = formatDateRangeLabel(orderVolumeRange);
  const activityEvents = activityRes?.data ?? [];
  const criticalStock = criticalStockRes?.data ?? [];

  const syncPct = stats?.syncStabilityPct ?? null;
  const syncHealthy = syncPct === null || syncPct >= 90;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Home"
        description="Store performance overview, sales volume & real time inventory telemetry"
      >
        {usesRange && <DateRangePicker value={orderVolumeRange} onChange={setOrderVolumeRange} />}
        <RefreshControl queryKeys={[["dashboard"]]} />
      </PageHeader>

      {isEmpty && (
        <EmptyState
          icon={LayoutDashboard}
          title="No widgets to show"
          description="Ask your organisation's Admin to add dashboard widgets to your role."
          className="py-24"
        />
      )}

      {statCount > 0 && (
        <MetricGrid columns={statCount as 1 | 2 | 3 | 4}>
          {can(WIDGET.inventoryValue) && (
            <MetricCard
              label="Total Inventory Value"
              value={stats ? formatCurrency(stats.totalInventoryValue) : "—"}
              badge={
                stats && stats.inventoryValueChangePct !== null
                  ? `${stats.inventoryValueChangePct >= 0 ? "+" : ""}${stats.inventoryValueChangePct.toFixed(1)}%`
                  : undefined
              }
              subLabel="Across all locations"
              icon={<Boxes className="h-4 w-4" />}
              tone={stats && stats.inventoryValueChangePct !== null && stats.inventoryValueChangePct < 0 ? "danger" : "accent"}
              loading={statsLoading}
              onClick={() => navigate("/inventory")}
            />
          )}
          {can(WIDGET.lowStock) && (
            <MetricCard
              label="Low Stock Items"
              value={stats?.lowStockCount ?? 0}
              badge={stats && stats.outOfStockCount > 0 ? `${stats.outOfStockCount} critical` : "Stable"}
              subLabel={
                stats && stats.outOfStockCount > 0 ? "Restock required urgently" : "All stock levels healthy"
              }
              icon={<AlertTriangle className="h-4 w-4" />}
              tone={stats && stats.outOfStockCount > 0 ? "danger" : "ok"}
              loading={statsLoading}
              onClick={() =>
                navigate(`/products?stock=${stats && stats.outOfStockCount > 0 ? "out_of_stock" : "low_stock"}`)
              }
            />
          )}
          {can(WIDGET.pendingOrders) && (
            <MetricCard
              label="Pending Orders"
              value={stats?.pendingOrdersCount ?? 0}
              badge={
                stats && stats.pendingOrdersCount > 0
                  ? `Avg ${stats.pendingOrdersAvgAgeHours.toFixed(1)}h`
                  : "Settled"
              }
              subLabel={stats && stats.pendingOrdersCount > 0 ? "Ready for warehouse pack" : "All orders settled"}
              icon={<Clock className="h-4 w-4" />}
              tone={stats && stats.pendingOrdersCount > 0 ? "warn" : "ok"}
              loading={statsLoading}
              onClick={() => navigate("/orders?fulfillment_status=pending")}
            />
          )}
          {can(WIDGET.syncStability) && (
            <MetricCard
              label="Sync Stability"
              value={syncPct !== null ? `${syncPct}%` : "—"}
              badge={stats ? (syncPct === null ? "No syncs yet" : syncHealthy ? "Healthy" : "Attention") : undefined}
              subLabel={stats ? `${stats.channelsOperational}/${stats.channelsTotal} channels operational` : undefined}
              icon={<Radio className="h-4 w-4" />}
              tone={syncHealthy ? "ok" : "danger"}
              loading={statsLoading}
              onClick={() => navigate("/channel-sync")}
            />
          )}
        </MetricGrid>
      )}

      {showRevenue && (
        <RevenueTrendChart
          points={volumePoints}
          previousPeriodRevenueCents={previousPeriodRevenueCents}
          rangeLabel={rangeLabel}
          loading={volumeLoading}
        />
      )}

      {(showVolume || showChannels) && (
        <div className={cn("grid grid-cols-1 gap-4", showVolume && showChannels && "lg:grid-cols-3")}>
          {showVolume && (
            <div className={cn(showChannels && "lg:col-span-2")}>
              <OrderVolumeChart points={volumePoints} loading={volumeLoading} showRevenue={showRevenue} />
            </div>
          )}
          {showChannels && (
            <ActiveChannelsCard channels={channels} loading={channelsLoading} tenantLogoUrl={tenantSettingsRes?.data?.logo_url} />
          )}
        </div>
      )}

      {(showActivity || showCriticalStock) && (
        <div className={cn("grid grid-cols-1 gap-3", showActivity && showCriticalStock && "lg:grid-cols-2")}>
          {showActivity && <RecentActivityCard events={activityEvents} loading={activityLoading} />}
          {showCriticalStock && <CriticalStockCard items={criticalStock} loading={criticalStockLoading} />}
        </div>
      )}
    </div>
  );
}
