import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type {
  GoogleConnectUrlResponse,
  GoogleAccountsResponse,
  GoogleCompleteConnectPayload,
} from "@/types/googleSettings";

// Consent precedes picking a Merchant Center account, so no params here.
export const getGoogleConnectUrl = async () => {
  const { data } = await apiClient.get<BeResponse<GoogleConnectUrlResponse>>("/google/oauth/connect-url");
  return data;
};

// After ?google_connect=choose_account: accounts this token can access.
export const getGoogleAccounts = async () => {
  const { data } = await apiClient.get<BeResponse<GoogleAccountsResponse>>("/google/oauth/accounts");
  return data;
};

// Finishes connect once an account is picked and feed settings confirmed.
export const completeGoogleConnect = async (payload: GoogleCompleteConnectPayload) => {
  const { data } = await apiClient.post<BeResponse<{ connected: boolean }>>("/google/oauth/complete", payload);
  return data;
};
