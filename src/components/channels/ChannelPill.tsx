import { getChannelLogo } from "@/components/channels/channelLogos";
import { cn } from "@/utils/cn";

export function ChannelPill({
  label,
  channelKey,
  count,
  active,
  onClick,
}: {
  label: string;
  /** Real channel key ("ebay", "google", ...) — shows that brand's own logo... */
  channelKey?: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  const BrandLogo = channelKey ? getChannelLogo(channelKey) : null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium transition-colors",
        active ? "bg-fg text-bg" : "text-fg/60 hover:bg-bg-2 hover:text-fg",
      )}
    >
      {BrandLogo ? <BrandLogo className="h-3.5 w-3.5 shrink-0" /> : null}
      {label}
      {count !== undefined ? (
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
            active ? "bg-bg/15 text-bg" : "bg-bg-2 text-fg/55",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}
