import { cn } from "@/utils/cn";

const TONE_STYLES = {
  accent: { box: "bg-accent/5 border-accent/20", icon: "text-accent" },
  // Non-status figure: turnover has no healthy threshold, so no status tone.
  neutral: { box: "bg-muted/40 border-border", icon: "text-fg/45" },
  warn: { box: "bg-warn/5 border-warn/20", icon: "text-warn" },
  danger: { box: "bg-danger/5 border-danger/20", icon: "text-danger" },
  ok: { box: "bg-ok/5 border-ok/20", icon: "text-ok" },
} as const;

export function InventoryInsightBox({
  tone,
  icon,
  label,
  value,
  caption,
}: {
  tone: keyof typeof TONE_STYLES;
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  caption?: string;
}) {
  const styles = TONE_STYLES[tone];
  return (
    // min-w-0: grid items default to min-width:auto, which blocks truncate.
    <div className={cn("min-w-0 space-y-1 rounded-xl border p-2.5", styles.box)}>
      <div className={cn("flex items-start gap-1.5", styles.icon)}>
        <span className="mt-0.5 shrink-0">{icon}</span>
        {/* Label wraps to 2 lines; truncating left it unreadable here. */}
        <span className="text-3xs font-semibold uppercase leading-tight">{label}</span>
      </div>
      <p className="truncate text-compact font-bold text-fg tabular-nums">{value}</p>
      {/* Wraps: truncating at ~70px cut mid-word, which reads as broken. */}
      {caption ? <p className={cn("text-3xs font-semibold leading-tight", styles.icon)}>{caption}</p> : null}
    </div>
  );
}
