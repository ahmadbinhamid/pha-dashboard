import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type {
  DashboardStats,
  OrderVolumeResponse,
  OrderVolumeParams,
  ChannelHealth,
  ActivityEvent,
  ActivityLogPage,
  ActivityAnalytics,
  CriticalStockItem,
  DashboardInsights,
  DashboardLayout,
  InsightWidgetKey,
} from "@/types/dashboard";

export const getDashboardStats = async () => {
  const { data } = await apiClient.get<BeResponse<DashboardStats>>("/dashboard/stats");
  return data;
};

export const getActiveChannels = async () => {
  const { data } = await apiClient.get<BeResponse<ChannelHealth[]>>("/dashboard/channels");
  return data;
};

export const getOrderVolume = async (params: OrderVolumeParams = { days: 7 }) => {
  const { data } = await apiClient.get<BeResponse<OrderVolumeResponse>>("/dashboard/order-volume", { params });
  return data;
};

export const getRecentActivity = async (limit = 10) => {
  const { data } = await apiClient.get<BeResponse<ActivityEvent[]>>("/dashboard/activity", {
    params: { limit },
  });
  return data;
};

export const getCriticalStock = async (limit = 10) => {
  const { data } = await apiClient.get<BeResponse<CriticalStockItem[]>>("/dashboard/critical-stock", {
    params: { limit },
  });
  return data;
};

export interface ListActivityLogParams {
  page?: number;
  limit?: number;
  type?: "" | "order" | "stock";
  from?: string;
  to?: string;
  search?: string;
}

export const listActivityLog = async (params: ListActivityLogParams = {}) => {
  const { data } = await apiClient.get<BeResponse<ActivityLogPage>>("/dashboard/activity-log", { params });
  return data;
};

export const getActivityAnalytics = async (params: { from?: string; to?: string } = {}) => {
  const { data } = await apiClient.get<BeResponse<ActivityAnalytics>>("/dashboard/activity-log/analytics", {
    params,
  });
  return data;
};

export const DASHBOARD_LAYOUT_QUERY_KEY = ["dashboard-layout"] as const;

export const getDashboardInsights = async (widgets: InsightWidgetKey[], params: OrderVolumeParams) => {
  const { data } = await apiClient.get<BeResponse<DashboardInsights>>("/dashboard/insights", {
    params: { ...params, widgets: widgets.join(",") },
  });
  return data;
};

// null until this person first customises their dashboard.
export const getDashboardLayout = async () => {
  const { data } = await apiClient.get<BeResponse<DashboardLayout | null>>("/dashboard/layout");
  return data;
};

export const saveDashboardLayout = async (layout: DashboardLayout) => {
  const { data } = await apiClient.put<BeResponse<DashboardLayout>>("/dashboard/layout", layout);
  return data;
};

export const resetDashboardLayout = async () => {
  const { data } = await apiClient.delete<BeResponse<null>>("/dashboard/layout");
  return data;
};
