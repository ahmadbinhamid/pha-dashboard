import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { CampaignPreview, EmailDesign } from "@/types/campaign";
import type { Automation, AutomationKind, AutomationPayload } from "@/types/automation";

export const AUTOMATIONS_QUERY_KEY = ["automations"] as const;
export const automationQueryKey = (kind: AutomationKind) => [...AUTOMATIONS_QUERY_KEY, kind] as const;

export const getAutomations = async () => (await apiClient.get<BeResponse<Automation[]>>("/campaigns/automations")).data;

export const getAutomation = async (kind: AutomationKind) =>
  (await apiClient.get<BeResponse<Automation>>(`/campaigns/automations/${kind}`)).data;

export const updateAutomation = async (kind: AutomationKind, payload: AutomationPayload) =>
  (await apiClient.patch<BeResponse<Automation>>(`/campaigns/automations/${kind}`, payload)).data;

export const setAutomationEnabled = async (kind: AutomationKind, enabled: boolean) =>
  (await apiClient.post<BeResponse<Automation>>(`/campaigns/automations/${kind}/enabled`, { enabled })).data;

export const previewAutomation = async (kind: AutomationKind, payload: { design: EmailDesign; subject: string; preheader: string }) =>
  (await apiClient.post<BeResponse<CampaignPreview>>(`/campaigns/automations/${kind}/preview`, payload)).data;
