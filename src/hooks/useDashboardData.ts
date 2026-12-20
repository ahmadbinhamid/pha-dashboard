import { useQuery } from "@tanstack/react-query";
import { INSIGHT_WIDGETS, STAT_ENDPOINT_WIDGETS } from "@/config/dashboardWidgets";
import { PAGE_REFETCH_MS } from "@/config/refresh";
import {
  getActiveChannels,
  getCriticalStock,
  getDashboardInsights,
  getDashboardStats,
  getOrderVolume,
  getRecentActivity,
} from "@/lib/api/dashboard";
import { getTenantSettings } from "@/lib/api/tenantSettings";
import type { DateRangeValue } from "@/utils/dateRange";
import type { DashboardWidgetKey } from "@/types/dashboard";

// Polls faster than PAGE_REFETCH_MS: lag here reads as "nothing is happening".
const ACTIVITY_REFETCH_MS = 30_000;

/** Loads what the widgets on screen need, and nothing for the others. */
export function useDashboardData(shown: DashboardWidgetKey[], range: DateRangeValue) {
  const has = (...keys: DashboardWidgetKey[]) => keys.some((key) => shown.includes(key));
  // In a fixed order, so moving widgets around never refetches.
  const insightKeys = INSIGHT_WIDGETS.filter((key) => shown.includes(key));

  const stats = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: getDashboardStats,
    enabled: has(...STAT_ENDPOINT_WIDGETS),
    refetchInterval: PAGE_REFETCH_MS,
  });
  const channels = useQuery({
    queryKey: ["dashboard", "channels"],
    queryFn: getActiveChannels,
    enabled: has("channels"),
    refetchInterval: PAGE_REFETCH_MS,
  });
  // Shared ["tenant-settings"] query key; supplies the storefront row's logo.
  const tenantSettings = useQuery({ queryKey: ["tenant-settings"], queryFn: getTenantSettings, enabled: has("channels") });
  // One series for Order Volume and Revenue Trends so their periods always agree.
  const volume = useQuery({
    queryKey: ["dashboard", "order-volume", range],
    queryFn: () => getOrderVolume(range),
    enabled: has("revenue", "order_volume"),
    refetchInterval: PAGE_REFETCH_MS,
  });
  const activity = useQuery({
    queryKey: ["dashboard", "activity"],
    queryFn: () => getRecentActivity(10),
    enabled: has("activity"),
    refetchInterval: ACTIVITY_REFETCH_MS,
  });
  const criticalStock = useQuery({
    queryKey: ["dashboard", "critical-stock"],
    queryFn: () => getCriticalStock(10),
    enabled: has("critical_stock"),
    refetchInterval: PAGE_REFETCH_MS,
  });
  const insights = useQuery({
    queryKey: ["dashboard", "insights", insightKeys, range],
    queryFn: () => getDashboardInsights(insightKeys, range),
    enabled: insightKeys.length > 0,
    refetchInterval: PAGE_REFETCH_MS,
    // Adding one widget keeps the others' figures up while it loads.
    placeholderData: (previous) => previous,
  });

  return { stats, channels, tenantSettings, volume, activity, criticalStock, insights, range };
}

export type DashboardData = ReturnType<typeof useDashboardData>;
