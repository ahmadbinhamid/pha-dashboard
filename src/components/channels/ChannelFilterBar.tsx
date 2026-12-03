import { Card } from "@/components/ui/Card";
import { ViewToggle, type ViewMode } from "@/components/ui/ViewToggle";
import type { ChannelSummary } from "@/types/channel";
import { ChannelPill } from "@/components/channels/ChannelPill";

// Pills, not a dropdown, so counts show; shares ProductsTab's p_channel param.
export function ChannelFilterBar({
  channels,
  totalProducts,
  value,
  onChange,
  view,
  onViewChange,
  showViewToggle = true,
}: {
  channels: ChannelSummary[];
  totalProducts: number;
  value: string;
  onChange: (value: string) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  showViewToggle?: boolean;
}) {
  return (
    <Card className="flex items-center gap-2 px-3 py-1.5">
      {/* Only the pills scroll, so the view toggle stays pinned and reachable */}
      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto max-lg:pr-6 max-lg:mask-r-from-85%">
        <ChannelPill
          label="All Channels"
          count={totalProducts}
          active={value === ""}
          onClick={() => onChange("")}
        />
        {channels.map((channel) => (
          <ChannelPill
            key={channel.key}
            label={channel.name}
            channelKey={channel.key}
            count={Object.values(channel.listing_counts).reduce((a, b) => a + b, 0)}
            active={value === channel.key}
            onClick={() => onChange(channel.key)}
          />
        ))}
        <ChannelPill label="Not Listed" active={value === "none"} onClick={() => onChange("none")} />
      </div>

      {showViewToggle ? <ViewToggle value={view} onChange={onViewChange} className="shrink-0" /> : null}
    </Card>
  );
}

