import { Store } from "lucide-react";
import { cn } from "@/utils/cn";
import { Image } from "@/components/ui/Image";
import { getChannelLogo } from "@/components/channels/channelLogos";
import { CATEGORICAL_COLOR_VARS as AVATAR_COLOR_VARS } from "@/config/categoricalColors";

// Identity-only channel chip (logo or initials); color never implies health.
export function channelAvatarColor(index: number) {
  return AVATAR_COLOR_VARS[index % AVATAR_COLOR_VARS.length];
}

export function channelInitials(name: string) {
  const words = name.trim().split(/\s+/);
  return words.length === 1 ? words[0].slice(0, 2).toUpperCase() : (words[0][0] + words[1][0]).toUpperCase();
}

export function ChannelAvatar({
  name,
  index,
  size = "sm",
  channelKey,
  // Tenant logo; only used when channelKey === "storefront" (tenant's own brand).
  logoUrl,
  className,
}: {
  name: string;
  /** Position among shown channels; picks the fallback color. */
  index: number;
  /** lg is a rounded tile with tinted initials, for cards. */
  size?: "sm" | "md" | "lg";
  /** e.g. "ebay" | "google" | "storefront"; resolves to a real logo. */
  channelKey?: string;
  logoUrl?: string | null;
  className?: string;
}) {
  const dimension = { sm: "h-5 w-5", md: "h-8 w-8", lg: "h-9 w-9" }[size];
  const iconDimension = { sm: "h-3 w-3", md: "h-4.5 w-4.5", lg: "h-5 w-5" }[size];
  const shape = size === "lg" ? "rounded-xl" : "rounded-full";
  const color = channelAvatarColor(index);

  const BrandLogo = channelKey ? getChannelLogo(channelKey) : null;
  const isStorefront = channelKey === "storefront";

  if (BrandLogo || isStorefront) {
    return (
      <span
        className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-bg-2 ring-1 ring-inset ring-border", shape, dimension, className)}
        aria-hidden="true"
      >
        {BrandLogo ? (
          <BrandLogo className={iconDimension} />
        ) : logoUrl ? (
          <Image src={logoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <Store className={cn(size === "lg" ? "h-4.5 w-4.5" : iconDimension, "text-fg/50")} />
        )}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center font-bold",
        shape,
        dimension,
        size === "sm" ? "text-4xs" : "text-xs",
        size !== "lg" && "text-white",
        className,
      )}
      style={
        size === "lg"
          ? { color, backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)` }
          : { backgroundColor: color }
      }
      aria-hidden="true"
    >
      {channelInitials(name)}
    </span>
  );
}
