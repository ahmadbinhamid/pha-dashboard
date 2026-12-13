import { cn } from "@/utils/cn";
import { Image } from "@/components/ui/Image";

export const APP_NAME = "Parts Manager";

// Pre-login product mark; the wordmark stays text so it follows the theme.
export function AppLogoMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-10 items-center gap-2.5", className)}>
      <Image priority src="/branding/logo-mark.png" alt="" className="h-full w-auto shrink-0" />
      <span className="text-3xl font-extrabold leading-none tracking-tight text-fg">
        Parts<span className="text-accent">Manager</span>
      </span>
    </div>
  );
}
