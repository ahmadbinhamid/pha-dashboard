import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { Refund, RefundableSummary, CreateRefundPayload } from "@/types/refund";

// Spec §2: order-scoped, mounted under /order (not the spec's /orders).

export const getRefundable = async (orderId: string) => {
  const { data } = await apiClient.get<BeResponse<RefundableSummary>>(`/order/${orderId}/refundable`);
  return data;
};

export const listRefunds = async (orderId: string) => {
  const { data } = await apiClient.get<BeResponse<Refund[]>>(`/order/${orderId}/refunds`);
  return data;
};

// Posts the intent only; the server computes and returns all money.
export const createRefund = async (orderId: string, payload: CreateRefundPayload) => {
  const { data } = await apiClient.post<BeResponse<Refund>>(`/order/${orderId}/refunds`, payload);
  return data;
};

export const voidRefund = async (refundId: string, reason: string) => {
  const { data } = await apiClient.post<BeResponse<Refund>>(`/refund/${refundId}/void`, { reason });
  return data;
};

export const retryRestock = async (refundId: string) => {
  const { data } = await apiClient.post<BeResponse<Refund>>(`/refund/${refundId}/retry-restock`);
  return data;
};
