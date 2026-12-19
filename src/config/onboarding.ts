import type { OnboardingStatus } from "@/types/onboarding";

type BadgeVariant = "default" | "ok" | "warn" | "danger" | "muted" | "outline";

// What the applicant sees about their application once it's sent.
export const ONBOARDING_STATUS_LABEL: Record<OnboardingStatus, { label: string; variant: BadgeVariant }> = {
  invitation_sent: { label: "Not started", variant: "muted" },
  in_progress: { label: "In progress", variant: "warn" },
  submitted: { label: "Submitted", variant: "ok" },
  under_review: { label: "Under review", variant: "ok" },
  approved: { label: "Approved", variant: "ok" },
  dealer_created: { label: "Account created", variant: "ok" },
  rejected: { label: "Not approved", variant: "danger" },
};

// The API's reply to a link it can't serve, by HTTP status.
export const ONBOARDING_LINK_ERROR: Record<number, string> = {
  404: "This onboarding link isn't valid. Check you opened the latest email.",
  410: "This onboarding link has expired. Ask the Parts Manager team for a new one.",
};
