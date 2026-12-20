import { useLocation } from "react-router-dom";
import { ActiveChannelsCard } from "@/components/dashboard/ActiveChannelsCard";
import { CriticalStockCard } from "@/components/dashboard/CriticalStockCard";
import { DashboardStatWidget } from "@/components/dashboard/DashboardStatWidget";
import { OrderVolumeChart } from "@/components/dashboard/OrderVolumeChart";
import { RankedListCard } from "@/components/dashboard/RankedListCard";
import { RecentActivityCard } from "@/components/dashboard/RecentActivityCard";
import { RevenueTrendChart } from "@/components/dashboard/RevenueTrendChart";
import { DASHBOARD_WIDGETS } from "@/config/dashboardWidgets";
import { PERMISSIONS } from "@/config/permissions";
import { reportDetailPath } from "@/config/reports";
import type { DashboardData } from "@/hooks/useDashboardData";
import { useMyAccess } from "@/hooks/useMyAccess";
import { formatDateRangeLabel } from "@/utils/dateRange";
import type { DashboardWidgetKey, InsightWidgetKey, RankedList } from "@/types/dashboard";
import type { ReportKey } from "@/types/reports";

interface DashboardWidgetProps {
  widget: DashboardWidgetKey;
  data: DashboardData;
}

/** Draws one widget from the page's shared data. */
export function DashboardWidget({ widget, data }: DashboardWidgetProps) {
  const { can } = useMyAccess();
  const { search } = useLocation();
  const { stats, channels, tenantSettings, volume, activity, criticalStock, insights, range } = data;
  const def = DASHBOARD_WIDGETS[widget];
  const points = volume.data?.data?.points ?? [];

  if (def.stat) {
    return (
      <DashboardStatWidget
        widget={widget}
        stats={stats.data?.data}
        insights={insights.data?.data}
        failed={stats.isError || insights.isError}
      />
    );
  }

  switch (widget) {
    case "revenue":
      return (
        <RevenueTrendChart
          points={points}
          previousPeriodRevenueCents={volume.data?.data?.previousPeriodRevenueCents}
          rangeLabel={formatDateRangeLabel(range)}
          loading={volume.isLoading}
        />
      );
    case "order_volume":
      return <OrderVolumeChart points={points} loading={volume.isLoading} showRevenue={can(PERMISSIONS.dashboard.revenue)} />;
    case "channels":
      return (
        <ActiveChannelsCard
          channels={channels.data?.data ?? []}
          loading={channels.isLoading}
          tenantLogoUrl={tenantSettings.data?.data?.logo_url}
        />
      );
    case "activity":
      return <RecentActivityCard events={activity.data?.data ?? []} loading={activity.isLoading} />;
    case "critical_stock":
      return <CriticalStockCard items={criticalStock.data?.data ?? []} loading={criticalStock.isLoading} />;
    default:
      return (
        <RankedListCard
          title={def.label}
          description={def.description}
          icon={def.icon}
          emptyText={def.ranged ? "No sales in this period." : "Nothing is sitting unsold."}
          list={insights.data?.data?.[widget as InsightWidgetKey] as RankedList | undefined}
          loading={insights.isLoading}
          href={can(PERMISSIONS.reports.view) ? reportDetailPath(widget as ReportKey, search) : undefined}
        />
      );
  }
}
