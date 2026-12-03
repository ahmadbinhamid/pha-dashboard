import { cn } from "@/utils/cn";
import { ChannelAvatar } from "@/components/channels/ChannelAvatar";
import { ViewOnChannelLink } from "@/components/channels/ViewOnChannelLink";
import { LISTING_DOT_COLOR, LISTING_STATUS_TEXT_COLOR, LISTING_SYNC_STATUS_CONFIG } from "@/config/listingStatus";
import type { ChannelSummary } from "@/types/channel";
import type { ListingLike } from "@/types/marketplace";

// Expanded panel: per-channel status, a live link, and one Open/List action.
export function ProductChannelDetail({
  channels,
  listings,
  onOpen,
  onList,
}: {
  channels: ChannelSummary[];
  listings: ListingLike[];
  onOpen: (platform: string) => void;
  onList: (platform: string) => void;
}) {
  // Keyed by string: channel keys come from the server registry.
  const byPlatform = new Map<string, ListingLike>(listings.map((l) => [l.platform, l]));

  return (
    <div className="divide-y divide-border/60">
      {channels.map((channel, index) => {
        const listing = byPlatform.get(channel.key);
        const isListed = !!listing;
        const status = listing?.sync_status;
        const statusLabel = listing ? (LISTING_SYNC_STATUS_CONFIG[listing.sync_status]?.label ?? listing.sync_status) : "Not listed";
        const statusColor = listing ? (LISTING_STATUS_TEXT_COLOR[listing.sync_status] ?? "text-fg/70") : "text-fg/40";

        return (
          <div key={channel.key} className="flex items-center gap-3 py-2.5">
            {/* Icon only: the brand mark already names the channel. */}
            <span className="flex w-10 shrink-0 items-center" title={channel.name}>
              <ChannelAvatar name={channel.name} index={index} channelKey={channel.key} size="md" />
            </span>
            {/* Same status dot as the collapsed row. */}
            <span
              className={cn("h-1.5 w-1.5 shrink-0 rounded-full", LISTING_DOT_COLOR[status ?? "not_listed"])}
              aria-hidden="true"
            />
            <span className={cn("w-20 shrink-0 text-xs font-medium", statusColor)}>{statusLabel}</span>
            <span className="flex-1 truncate text-xs text-fg/45">
              {listing?.synced_at
                ? `Synced ${new Date(listing.synced_at).toLocaleDateString("en-AU")}`
                : isListed
                  ? "Queued for next sync"
                  : "Ready to publish"}
            </span>
            <ViewOnChannelLink url={listing?.external_url} channelName={channel.name} compact />
            <button
              type="button"
              onClick={() => (isListed ? onOpen(channel.key) : onList(channel.key))}
              className={cn(
                "shrink-0 text-xs font-medium transition-colors",
                isListed ? "text-fg/60 hover:text-fg" : "text-accent hover:text-accent/80",
              )}
            >
              {isListed ? "Open →" : "List →"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
