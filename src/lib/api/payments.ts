import { apiClient } from "./client";
import type { BeResponse, PaginatedData } from "./base";
import type { Payment, PaymentDetail, PaymentListParams, PaymentStats } from "@/types/payment";

export const PAYMENTS_QUERY_KEY = ["payments"] as const;
export const paymentQueryKey = (id: string) => ["payment", id] as const;

export const getPayments = async (params: PaymentListParams = {}) => {
  const { data } = await apiClient.get<BeResponse<PaginatedData<Payment>>>("/payment", { params });
  return data;
};

export const getPaymentStats = async (params: Omit<PaymentListParams, "page" | "limit"> = {}) => {
  const { data } = await apiClient.get<BeResponse<PaymentStats>>("/payment/stats", { params });
  return data;
};

export const getPayment = async (id: string) => {
  const { data } = await apiClient.get<BeResponse<PaymentDetail>>(`/payment/${id}`);
  return data;
};
