import type { CampaignRun, CampaignTotals } from "@/types/campaign";

/** "42.5%", or a dash when there was nothing to measure against. */
export function formatRate(rate: number | null | undefined) {
  return rate == null ? "—" : `${rate}%`;
}

/** Only Mailjet sends report opens, clicks and bounces. */
export const hasTracking = (totals: Pick<CampaignTotals, "tracked_sent"> | undefined) => (totals?.tracked_sent ?? 0) > 0;

/** Clicks are known for Mailjet sends and for SMTP sends with tracked links. */
export const hasClickTracking = (totals: Pick<CampaignTotals, "tracked_sent" | "smtp_click_sent"> | undefined) =>
  hasTracking(totals) || (totals?.smtp_click_sent ?? 0) > 0;

export const isTrackedRun = (run: Pick<CampaignRun, "transport">) => run.transport === "mailjet";

/** Readable parts of a tracked link: the page path, and the site it's on. */
export function linkParts(url: string) {
  try {
    const u = new URL(url);
    return { page: `${u.pathname}`.replace(/\/$/, "") || "/", site: u.host.replace(/^www\./, "") };
  } catch {
    return { page: url, site: "" };
  }
}
