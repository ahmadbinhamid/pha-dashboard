import { cn } from "@/utils/cn";

export function StatusDot({ on }: { on: boolean }) {
  return <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", on ? "bg-accent" : "bg-fg/30")} />;
}
