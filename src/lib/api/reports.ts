import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type {
  ReportsDateRangeParams,
  ReportsSummary,
  RevenueByChannelRow,
  TopCategoryRow,
  SalesPerformanceRow,
  InventoryTurnoverResponse,
  ReportDetail,
  ReportFormat,
  ReportKey,
  ReportSchedule,
  ReportScheduleInput,
} from "@/types/reports";

export const getReportsSummary = async (params: ReportsDateRangeParams) => {
  const { data } = await apiClient.get<BeResponse<ReportsSummary>>("/reports/summary", { params });
  return data;
};

export const getRevenueByChannel = async (params: ReportsDateRangeParams) => {
  const { data } = await apiClient.get<BeResponse<RevenueByChannelRow[]>>("/reports/revenue-by-channel", { params });
  return data;
};

export const getTopCategories = async (params: ReportsDateRangeParams & { limit?: number }) => {
  const { data } = await apiClient.get<BeResponse<TopCategoryRow[]>>("/reports/top-categories", { params });
  return data;
};

export const getSalesPerformance = async (params: ReportsDateRangeParams) => {
  const { data } = await apiClient.get<BeResponse<SalesPerformanceRow[]>>("/reports/sales-performance", { params });
  return data;
};

export const getInventoryTurnover = async (params: ReportsDateRangeParams) => {
  const { data } = await apiClient.get<BeResponse<InventoryTurnoverResponse>>("/reports/inventory-turnover", { params });
  return data;
};

export const getReportDetail = async (report: ReportKey, params: ReportsDateRangeParams) => {
  const { data } = await apiClient.get<BeResponse<ReportDetail>>(`/reports/detail/${report}`, { params });
  return data;
};

// A dozen reports over a long range can take a while to draw.
const REPORT_FILE_TIMEOUT_MS = 120_000;

export const exportReports = async ({ reports, ...params }: ReportsDateRangeParams & { reports: ReportKey[]; format: ReportFormat }) => {
  const response = await apiClient.get("/reports/export", {
    params: { ...params, reports: reports.join(",") },
    responseType: "blob",
    timeout: REPORT_FILE_TIMEOUT_MS,
  });
  const disposition = response.headers["content-disposition"] as string | undefined;
  const filename = disposition?.match(/filename="?([^"]+)"?/)?.[1] ?? `reports.${params.format}`;
  return { blob: response.data as Blob, filename };
};

export const REPORT_SCHEDULES_QUERY_KEY = ["report-schedules"] as const;

export const getReportSchedules = async () => {
  const { data } = await apiClient.get<BeResponse<ReportSchedule[]>>("/reports/schedules");
  return data;
};

export const createReportSchedule = async (input: ReportScheduleInput) => {
  const { data } = await apiClient.post<BeResponse<ReportSchedule>>("/reports/schedules", input);
  return data;
};

export const updateReportSchedule = async (id: string, input: Partial<ReportScheduleInput>) => {
  const { data } = await apiClient.patch<BeResponse<ReportSchedule>>(`/reports/schedules/${id}`, input);
  return data;
};

export const deleteReportSchedule = async (id: string) => {
  const { data } = await apiClient.delete<BeResponse<null>>(`/reports/schedules/${id}`);
  return data;
};

export const sendReportScheduleNow = async (id: string) => {
  const { data } = await apiClient.post<BeResponse<ReportSchedule>>(`/reports/schedules/${id}/send`, undefined, {
    timeout: REPORT_FILE_TIMEOUT_MS,
  });
  return data;
};
