import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { AuthUser, LoginChallenge } from "@/types/auth";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifyOtpPayload {
  // From login(): proves the password step, so a code alone opens nothing.
  pending_token: string;
  otp: string;
}

// Creates a new tenant plus its first admin user, not joining an existing one.
export interface RegisterTenantPayload {
  company_name: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}

// 2FA accounts get a challenge for verifyOtp; others get a token.
export type LoginResponseData = AuthUser | LoginChallenge;

export async function login(payload: LoginPayload) {
  const { data } = await apiClient.post<BeResponse<LoginResponseData>>(
    "/auth/login",
    payload,
  );
  return data;
}

export async function registerTenant(payload: RegisterTenantPayload) {
  // Same shape as login: the new account is active immediately.
  const { data } = await apiClient.post<BeResponse<AuthUser>>(
    "/auth/register-tenant",
    payload,
  );
  return data;
}

export async function verifyOtp(payload: VerifyOtpPayload) {
  const { data } = await apiClient.post<BeResponse<AuthUser>>(
    "/auth/verify-otp",
    payload,
  );
  return data;
}

export async function resendOtp(pendingToken: string) {
  const { data } = await apiClient.post<BeResponse>("/auth/resend-otp", { pending_token: pendingToken });
  return data;
}

export async function getProfile() {
  const { data } = await apiClient.get<BeResponse<AuthUser>>("/user/profile");
  return data;
}

export async function updateProfile(payload: { first_name: string; last_name: string }) {
  const { data } = await apiClient.put<BeResponse<AuthUser>>("/user", payload);
  return data;
}

export async function setTwoFactor(payload: { enabled: boolean; current_password?: string }) {
  const { data } = await apiClient.patch<BeResponse<AuthUser>>("/user/two-factor", payload);
  return data;
}

export async function forgotPassword(email: string) {
  const { data } = await apiClient.post<BeResponse>("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword(payload: { token: string; new_password: string }) {
  const { data } = await apiClient.post<BeResponse>("/auth/reset-password", payload);
  return data;
}

export async function changePassword(payload: { current_password: string; new_password: string }) {
  const { data } = await apiClient.post<BeResponse>("/auth/change-password", payload);
  return data;
}
