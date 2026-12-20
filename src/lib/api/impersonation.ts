import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { ImpersonationSession } from "@/types/access";

// Only valid with an impersonation token; the console starts sessions.
export const getCurrentImpersonation = async () =>
  (await apiClient.get<BeResponse<ImpersonationSession>>("/impersonation/current")).data;

export const exitImpersonation = async () =>
  (await apiClient.post<BeResponse<null>>("/impersonation/exit", {})).data;
