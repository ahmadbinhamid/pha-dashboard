import type { CampaignRun, CampaignTotals } from "@/types/campaign";

/** "42.5%", or a dash when there was nothing to measure against. */
export function formatRate(rate: number | null | undefined) {
  return rate == null ? "—" : `${rate}%`;
}

/** Only Mailjet sends report opens, clicks and bounces. */
export const hasTracking = (totals: Pick<CampaignTotals, "tracked_sent"> | undefined) => (totals?.tracked_sent ?? 0) > 0;

export const isTrackedRun = (run: Pick<CampaignRun, "transport">) => run.transport === "mailjet";
