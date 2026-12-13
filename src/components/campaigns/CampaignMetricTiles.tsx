import { AlertTriangle, MailCheck, MailX, MousePointerClick, MailOpen, Send, UserMinus } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { MetricGrid } from "@/components/dashboard/MetricGrid";
import { formatRate, hasClickTracking, hasTracking } from "@/lib/campaigns/campaignStats";
import type { CampaignTotals } from "@/types/campaign";

interface CampaignMetricTilesProps {
  totals: CampaignTotals | undefined;
  loading?: boolean;
}

const ICON = "h-4 w-4";

/** Sent, delivery, opens, clicks, bounces and unsubscribes, as tiles. */
export function CampaignMetricTiles({ totals, loading }: CampaignMetricTilesProps) {
  const t = totals;
  const tracked = hasTracking(t);
  const clicksKnown = hasClickTracking(t);
  const num = (n: number | undefined) => (n === undefined ? "—" : n.toLocaleString());

  const sent = (
    <MetricCard
      size="sm"
      label="Emails sent"
      value={num(t?.sent)}
      subLabel={tracked && t?.failed ? `${num(t.failed)} failed` : "Accepted for delivery"}
      icon={<Send className={ICON} />}
      loading={loading}
    />
  );
  const clicks = (
    <MetricCard
      size="sm"
      label="Click rate"
      value={formatRate(t?.rates.click)}
      subLabel={`${num(t?.clicked)} clicked`}
      icon={<MousePointerClick className={ICON} />}
      loading={loading}
    />
  );
  const unsubscribes = (
    <MetricCard
      size="sm"
      label="Unsubscribes"
      value={num(t?.unsubscribed)}
      subLabel={
        t?.spam
          ? `${t.spam} marked as spam`
          : tracked
            ? `${formatRate(t?.rates.unsubscribe)} of recipients`
            : "From unsubscribe links"
      }
      icon={<UserMinus className={ICON} />}
      tone="warn"
      loading={loading}
    />
  );

  // SMTP can't report delivery, opens or bounces, so only known stats show.
  if (!tracked) {
    return (
      <MetricGrid columns={clicksKnown ? 4 : 3}>
        {sent}
        <MetricCard
          size="sm"
          label="Failed to send"
          value={num(t?.failed)}
          subLabel={t?.failed ? "Rejected by your mailbox" : "None rejected"}
          icon={<AlertTriangle className={ICON} />}
          tone={t?.failed ? "danger" : "ok"}
          loading={loading}
        />
        {clicksKnown ? clicks : null}
        {unsubscribes}
      </MetricGrid>
    );
  }

  return (
    <MetricGrid columns={3}>
      {sent}
      <MetricCard
        size="sm"
        label="Delivered"
        value={formatRate(t?.rates.delivery)}
        subLabel={`${num(t?.delivered)} delivered`}
        icon={<MailCheck className={ICON} />}
        tone="ok"
        loading={loading}
      />
      <MetricCard
        size="sm"
        label="Open rate"
        value={formatRate(t?.rates.open)}
        subLabel={`${num(t?.opened)} opened`}
        icon={<MailOpen className={ICON} />}
        loading={loading}
      />
      {clicks}
      <MetricCard
        size="sm"
        label="Bounce rate"
        value={formatRate(t?.rates.bounce)}
        subLabel={`${num(t?.bounced)} bounced`}
        icon={<MailX className={ICON} />}
        tone={(t?.rates.bounce ?? 0) >= 5 ? "danger" : "accent"}
        loading={loading}
      />
      {unsubscribes}
    </MetricGrid>
  );
}
