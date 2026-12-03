import type { ComponentType } from "react";
import { cn } from "@/utils/cn";

export function StatIcon({ icon: Icon, className }: { icon: ComponentType<{ className?: string }>; className?: string }) {
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent", className)}>
      <Icon className="h-4 w-4" />
    </div>
  );
}
