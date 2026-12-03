import { cn } from "@/utils/cn";
import { Image } from "@/components/ui/Image";

// Per-tenant logo_url; falls back to an initial-letter badge when unset.
export function TenantLogo({
  logoUrl,
  name,
  className,
  sizeClass = "h-12",
  maxWidthClass = "max-w-[220px]",
  priority,
  // "cover" fills square badge slots so a non-square logo's corners don't show.
  objectFit = "contain",
}: {
  logoUrl?: string | null;
  name?: string | null;
  className?: string;
  sizeClass?: string;
  maxWidthClass?: string;
  priority?: boolean;
  objectFit?: "contain" | "cover";
}) {
  if (logoUrl) {
    if (objectFit === "cover") {
      // fill mode: the ancestor must be `relative` with an explicit square size.
      return <Image src={logoUrl} alt={name || "Business logo"} priority={priority} fill objectFit="cover" className={className} />;
    }
    return (
      <Image
        src={logoUrl}
        alt={name || "Business logo"}
        width={1024}
        height={1024}
        priority={priority}
        objectFit={objectFit}
        className={cn("w-auto object-center", sizeClass, maxWidthClass, className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={name || "Business logo"}
      className={cn(
        "flex aspect-square items-center justify-center rounded-xs bg-accent/15 font-semibold text-accent",
        sizeClass,
        maxWidthClass,
        className,
      )}
    >
      {name?.trim()?.[0]?.toUpperCase() || "?"}
    </div>
  );
}
