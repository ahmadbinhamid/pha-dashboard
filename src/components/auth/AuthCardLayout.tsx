import { AppLogoMark } from "@/components/branding/AppLogoMark";
import { Card } from "@/components/ui/Card";
import { cn } from "@/utils/cn";

interface AuthCardLayoutProps {
  children: React.ReactNode;
  // "wide" fits a longer public form, such as dealer onboarding.
  size?: "default" | "wide";
}

// Centred logo + card frame shared by the password and public form pages.
export function AuthCardLayout({ children, size = "default" }: AuthCardLayoutProps) {
  return (
    <div className={cn("grid min-h-dvh place-items-center bg-bg px-4", size === "wide" && "py-10")}>
      <div className={cn("w-full", size === "wide" ? "max-w-3xl" : "max-w-105")}>
        <div className="mb-6 flex flex-col items-center justify-center gap-2">
          {/* The lockup spells out the app name, so no separate label. */}
          <AppLogoMark className="h-12" />
          <div className="text-xs text-fg/60">Inventory &amp; Listings</div>
        </div>
        <Card className="overflow-hidden bg-bg/80 backdrop-blur supports-backdrop-filter:bg-bg/65">{children}</Card>
      </div>
    </div>
  );
}
