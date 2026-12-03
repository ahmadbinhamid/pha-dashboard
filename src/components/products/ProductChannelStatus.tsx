import { cn } from "@/utils/cn";
import { LISTING_SYNC_STATUS_CONFIG, LISTING_DOT_COLOR } from "@/config/listingStatus";
import type { ChannelSummary } from "@/types/channel";
import type { ListingLike } from "@/types/marketplace";

// NOTE: channels come from GET /channels; a dot's colour is only ever status.

// Collapsed "Channels" cell: a status dot per channel plus "2/6 live".
export function ProductChannelDots({
  channels,
  listings,
}: {
  channels: ChannelSummary[];
  listings: ListingLike[];
}) {
  // Keyed by string: channel keys come from the server registry.
  const byPlatform = new Map<string, ListingLike>(listings.map((l) => [l.platform, l]));
  const liveCount = channels.filter((c) => byPlatform.get(c.key)?.sync_status === "synced").length;
  const pendingCount = channels.filter((c) => byPlatform.get(c.key)?.sync_status === "pending").length;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        {channels.map((channel) => {
          const listing = byPlatform.get(channel.key);
          const status = listing?.sync_status ?? "not_listed";
          return (
            <span
              key={channel.key}
              title={`${channel.name}: ${LISTING_SYNC_STATUS_CONFIG[status]?.label ?? status}`}
              className={cn("h-2 w-2 shrink-0 rounded-full", LISTING_DOT_COLOR[status] ?? "bg-fg/20")}
            />
          );
        })}
      </div>
      <span className="whitespace-nowrap text-xs text-fg/50">
        {liveCount}/{channels.length} live{pendingCount > 0 ? ` · ${pendingCount} syncing` : ""}
      </span>
    </div>
  );
}

