import { cn } from "@/utils/cn";

export type InlineNoticeVariant = "ok" | "warn" | "danger" | "info";

// Same tone names as Badge, so a status maps to both without translation.
const styles: Record<InlineNoticeVariant, string> = {
  ok: "bg-tag-success-bg text-tag-success-fg",
  warn: "bg-tag-warn-bg text-tag-warn-fg",
  danger: "bg-tag-danger-bg text-tag-danger-fg",
  info: "bg-accent/5 text-fg/70 ring-1 ring-inset ring-accent/15",
};

interface InlineNoticeProps {
  variant: InlineNoticeVariant;
  children: React.ReactNode;
  // Leading icon, e.g. a lightbulb for a tip.
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}

// Inline status message (callback result, error, warning) inside a card.
export function InlineNotice({ variant, children, icon: Icon, className }: InlineNoticeProps) {
  if (!Icon) return <p className={cn("rounded-xs px-3 py-2 text-sm", styles[variant], className)}>{children}</p>;
  return (
    <p className={cn("flex items-start gap-2 rounded-xs px-3 py-2 text-sm", styles[variant], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
