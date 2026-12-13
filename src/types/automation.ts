// Marketing automations, mirroring server/src/models/CampaignAutomation.js.

import type { LucideIcon } from "lucide-react";
import type { EmailDesign } from "@/types/campaign";
import type { FollowUpSendCounts } from "@/types/followup";

export type AutomationKind = "abandoned_cart" | "welcome" | "win_back";

export interface Automation {
  kind: AutomationKind;
  // Hours or days, per AUTOMATION_KINDS[kind].unit.
  delay: number;
  subject: string;
  preheader: string;
  design?: EmailDesign | null;
  enabled: boolean;
  enabled_at: string | null;
  // Has a saved email, so it can be switched on.
  configured: boolean;
  sends: FollowUpSendCounts;
}

export interface AutomationPayload {
  delay?: number;
  subject?: string;
  preheader?: string;
  design?: EmailDesign | null;
}

export interface AutomationKindMeta {
  label: string;
  icon: LucideIcon;
  description: string;
  unit: "hours" | "days";
  min: number;
  max: number;
  delayLabel: string;
  starterKey: string;
  subject: string;
  preheader: string;
  note: string;
  // Set when product blocks show the recipient's own items.
  productsSource?: string;
}
