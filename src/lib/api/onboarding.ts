import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { OnboardingForm, OnboardingPayload } from "@/types/onboarding";

// Public: the emailed link's token is the only credential.
const path = (token: string) => `/onboarding/token/${encodeURIComponent(token)}`;

export const getOnboardingForm = async (token: string) =>
  (await apiClient.get<BeResponse<OnboardingForm>>(path(token))).data;

export const saveOnboardingDraft = async (token: string, payload: OnboardingPayload) =>
  (await apiClient.put<BeResponse<OnboardingForm>>(path(token), payload)).data;

export const submitOnboarding = async (token: string, payload: OnboardingPayload) =>
  (await apiClient.post<BeResponse<OnboardingForm>>(`${path(token)}/submit`, payload)).data;
