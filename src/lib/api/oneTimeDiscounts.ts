import { apiClient } from "./client";
import type { BeResponse, PaginatedData } from "./base";
import type {
  GenerateOneTimeDiscountPayload,
  OneTimeDiscount,
  OneTimeDiscountDetail,
  OneTimeDiscountListParams,
} from "@/types/discount";

const BASE = "/discounts/one-time";

export const ONE_TIME_DISCOUNTS_QUERY_KEY = ["discounts", "one-time"] as const;
export const oneTimeDiscountQueryKey = (id: string) => [...ONE_TIME_DISCOUNTS_QUERY_KEY, "detail", id] as const;

export const getOneTimeDiscounts = async (params: OneTimeDiscountListParams) =>
  (await apiClient.get<BeResponse<PaginatedData<OneTimeDiscount>>>(BASE, { params })).data;

export const getOneTimeDiscount = async (id: string) =>
  (await apiClient.get<BeResponse<OneTimeDiscountDetail>>(`${BASE}/${id}`)).data;

export const generateOneTimeDiscount = async (payload: GenerateOneTimeDiscountPayload) =>
  (await apiClient.post<BeResponse<OneTimeDiscountDetail>>(BASE, payload)).data;

export const emailOneTimeDiscount = async (id: string, email: string) =>
  (await apiClient.post<BeResponse<OneTimeDiscountDetail>>(`${BASE}/${id}/email`, { email })).data;

export const disableOneTimeDiscount = async (id: string) =>
  (await apiClient.post<BeResponse<OneTimeDiscountDetail>>(`${BASE}/${id}/disable`)).data;
