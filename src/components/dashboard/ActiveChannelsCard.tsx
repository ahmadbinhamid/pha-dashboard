import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { DashboardSectionLabel } from "@/components/dashboard/DashboardSectionLabel";
import { ChannelAvatar } from "@/components/channels/ChannelAvatar";
import { cn } from "@/utils/cn";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { ChannelHealth } from "@/types/dashboard";

const STATUS_LABEL: Record<ChannelHealth["status"], string> = {
  operational: "Active",
  attention: "Attention",
  not_connected: "Not connected",
};

const STATUS_DOT: Record<ChannelHealth["status"], string> = {
  operational: "bg-ok",
  attention: "bg-danger",
  not_connected: "bg-fg/30",
};

const STATUS_TEXT: Record<ChannelHealth["status"], string> = {
  operational: "text-ok",
  attention: "text-danger",
  not_connected: "text-fg/45",
};

const STATUS_BORDER: Record<ChannelHealth["status"], string> = {
  operational: "border-border",
  attention: "border-danger/50",
  not_connected: "border-border",
};


function channelDetail(channel: ChannelHealth) {
  if (channel.detail) return channel.detail;
  if (channel.status === "not_connected") return "No listings yet";
  const relative = formatRelativeTime(channel.lastSyncedAt);
  return relative ? `Synced ${relative}` : "Not yet synced";
}


export function ActiveChannelsCard({
  channels,
  loading,
  tenantLogoUrl,
}: {
  channels: ChannelHealth[];
  loading?: boolean;
  /** Tenant's uploaded logo (Branding settings), shown for "storefront". */
  tenantLogoUrl?: string | null;
}) {
  const navigate = useNavigate();
  const connectedCount = channels.filter((c) => c.status !== "not_connected").length;

  return (
    <Card className="flex h-full flex-col p-4 shadow-card transition-shadow duration-300 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between">
        <DashboardSectionLabel>Sales Channels</DashboardSectionLabel>
        {!loading && channels.length > 0 && (
          <Badge variant="ok">
            {connectedCount} Connected
          </Badge>
        )}
      </div>

      <CardContent className="flex-1 space-y-2 px-0 pt-4">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : (
          channels.map((channel, i) => (
            <div
              key={channel.key}
              onClick={() => navigate(`/channel-sync?platform=${channel.key}&status=all`)}
              className={cn(
                "group flex cursor-pointer items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-muted/70",
                STATUS_BORDER[channel.status],
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <ChannelAvatar
                  size="lg"
                  name={channel.name}
                  index={i}
                  channelKey={channel.key}
                  logoUrl={tenantLogoUrl}
                  className="transition-transform duration-200 group-hover:scale-105"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-fg">{channel.name}</div>
                  <div className="truncate text-xs text-fg/50">{channelDetail(channel)}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className={cn("flex items-center gap-1 whitespace-nowrap text-2xs font-semibold", STATUS_TEXT[channel.status])}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[channel.status])} aria-hidden="true" />
                  {STATUS_LABEL[channel.status]}
                </span>
                <ChevronRight className="h-4 w-4 text-fg/30 transition group-hover:translate-x-0.5 group-hover:text-fg/60" />
              </div>
            </div>
          ))
        )}
      </CardContent>

      <Button variant="primary" size="sm" className="mt-2 w-full gap-1.5" onClick={() => navigate("/settings/integrations")}>
        Manage All Integrations
        <ChevronRight className="h-3.5 w-3.5" />
      </Button>
    </Card>
  );
}
