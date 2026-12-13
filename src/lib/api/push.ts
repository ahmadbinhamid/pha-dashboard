import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { PushConfig, PushDevicePayload } from "@/types/push";

export const getPushConfig = async () => (await apiClient.get<BeResponse<PushConfig>>("/push/config")).data;

export const registerPushDevice = async (device: PushDevicePayload) =>
  (await apiClient.put<BeResponse<null>>("/push/device", device)).data;

export const removePushDevice = async (endpoint: string) =>
  (await apiClient.delete<BeResponse<null>>("/push/device", { data: { endpoint } })).data;
