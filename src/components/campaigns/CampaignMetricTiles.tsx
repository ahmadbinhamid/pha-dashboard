import { MailCheck, MailX, MousePointerClick, MailOpen, Send, UserMinus } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { MetricGrid } from "@/components/dashboard/MetricGrid";
import { formatRate, hasClickTracking, hasTracking } from "@/lib/campaigns/campaignStats";
import type { CampaignTotals } from "@/types/campaign";

interface CampaignMetricTilesProps {
  totals: CampaignTotals | undefined;
  loading?: boolean;
}

const ICON = "h-4 w-4";
const UNTRACKED = "Needs Mailjet";

/** Sent, delivery, opens, clicks, bounces and unsubscribes, as tiles. */
export function CampaignMetricTiles({ totals, loading }: CampaignMetricTilesProps) {
  const tracked = hasTracking(totals);
  const clicksKnown = hasClickTracking(totals);
  const t = totals;
  const count = (n: number | undefined, label: string) => (tracked && n !== undefined ? `${n.toLocaleString()} ${label}` : UNTRACKED);

  return (
    <MetricGrid columns={3}>
      <MetricCard
        size="sm"
        label="Emails sent"
        value={t ? t.sent.toLocaleString() : "—"}
        subLabel={t?.failed ? `${t.failed.toLocaleString()} failed` : "Accepted for delivery"}
        icon={<Send className={ICON} />}
        loading={loading}
      />
      <MetricCard
        size="sm"
        label="Delivered"
        value={tracked ? formatRate(t?.rates.delivery) : "—"}
        subLabel={count(t?.delivered, "delivered")}
        icon={<MailCheck className={ICON} />}
        tone="ok"
        loading={loading}
      />
      <MetricCard
        size="sm"
        label="Open rate"
        value={tracked ? formatRate(t?.rates.open) : "—"}
        subLabel={count(t?.opened, "opened")}
        icon={<MailOpen className={ICON} />}
        loading={loading}
      />
      <MetricCard
        size="sm"
        label="Click rate"
        value={clicksKnown ? formatRate(t?.rates.click) : "—"}
        subLabel={clicksKnown && t ? `${t.clicked.toLocaleString()} clicked` : UNTRACKED}
        icon={<MousePointerClick className={ICON} />}
        loading={loading}
      />
      <MetricCard
        size="sm"
        label="Bounce rate"
        value={tracked ? formatRate(t?.rates.bounce) : "—"}
        subLabel={count(t?.bounced, "bounced")}
        icon={<MailX className={ICON} />}
        tone={tracked && (t?.rates.bounce ?? 0) >= 5 ? "danger" : "accent"}
        loading={loading}
      />
      <MetricCard
        size="sm"
        label="Unsubscribes"
        value={t ? t.unsubscribed.toLocaleString() : "—"}
        subLabel={t?.spam ? `${t.spam} marked as spam` : `${formatRate(t?.rates.unsubscribe)} of recipients`}
        icon={<UserMinus className={ICON} />}
        tone="warn"
        loading={loading}
      />
    </MetricGrid>
  );
}
