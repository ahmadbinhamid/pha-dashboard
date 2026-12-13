import { cn } from "@/utils/cn";
import type { IntegrationDefinition } from "@/config/integrations";
import { Image } from "@/components/ui/Image";

interface IntegrationIconProps {
  integration: IntegrationDefinition;
  // Tenant logo; stands in for the storefront on Custom domains.
  logoUrl?: string | null;
  size?: "md" | "lg";
}

/** An integration's logo or icon on its chip. */
export function IntegrationIcon({ integration, logoUrl, size = "md" }: IntegrationIconProps) {
  const showLogo = integration.id === "domains" && !!logoUrl;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl",
        size === "lg" ? "h-12 w-12" : "h-10 w-10",
        integration.logoTile ? "bg-bg-2 p-2 ring-1 ring-border ring-inset" : "bg-accent/10 text-accent",
      )}
    >
      {showLogo ? (
        <Image src={logoUrl} alt="" className="h-full w-full object-contain" />
      ) : (
        integration.icon({ className: size === "lg" ? "h-6 w-6" : "h-5 w-5" })
      )}
    </span>
  );
}
