import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { ConnectMailjetPayload, MailjetSenderPayload, MailjetStatus } from "@/types/mailjet";

export const MAILJET_STATUS_QUERY_KEY = ["mailjet-status"] as const;

export const getMailjetStatus = async () => {
  const { data } = await apiClient.get<BeResponse<MailjetStatus>>("/campaigns/mailjet");
  return data;
};

export const connectMailjet = async (payload: ConnectMailjetPayload) => {
  const { data } = await apiClient.put<BeResponse<MailjetStatus>>("/campaigns/mailjet", payload);
  return data;
};

export const disconnectMailjet = async () => {
  const { data } = await apiClient.delete<BeResponse<MailjetStatus>>("/campaigns/mailjet");
  return data;
};

export const setMailjetSender = async (payload: MailjetSenderPayload) => {
  const { data } = await apiClient.put<BeResponse<MailjetStatus>>("/campaigns/mailjet/sender", payload);
  return data;
};

export const refreshMailjetSender = async () => {
  const { data } = await apiClient.post<BeResponse<MailjetStatus>>("/campaigns/mailjet/sender/refresh");
  return data;
};
