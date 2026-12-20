import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useInStatGroup } from "@/context/statGroup";
import { cn } from "@/utils/cn";

export type MetricCardTone = "accent" | "danger" | "warn" | "ok";

// Full class strings: Tailwind can't see template-literal ones like bg-${tone}.
const TONE_STYLES: Record<
  MetricCardTone,
  { icon: string; iconHover: string; bar: string; ring: string; caption: string }
> = {
  accent: {
    icon: "bg-accent/10 text-accent",
    iconHover: "group-hover:bg-accent group-hover:text-accent-fg",
    bar: "bg-gradient-to-r from-accent to-accent/40",
    ring: "hover:ring-accent/50",
    caption: "group-hover:text-accent",
  },
  danger: {
    icon: "bg-danger/10 text-danger",
    iconHover: "group-hover:bg-danger group-hover:text-danger-fg",
    bar: "bg-gradient-to-r from-danger to-warn",
    ring: "hover:ring-danger/50",
    caption: "group-hover:text-danger",
  },
  warn: {
    icon: "bg-warn/10 text-warn",
    iconHover: "group-hover:bg-warn group-hover:text-warn-fg",
    bar: "bg-gradient-to-r from-warn to-warn/40",
    ring: "hover:ring-warn/50",
    caption: "group-hover:text-warn",
  },
  ok: {
    icon: "bg-ok/10 text-ok",
    iconHover: "group-hover:bg-ok group-hover:text-ok-fg",
    bar: "bg-gradient-to-r from-ok to-ok/40",
    ring: "hover:ring-ok/50",
    caption: "group-hover:text-ok",
  },
};

export type MetricCardSize = "sm" | "md";

// md: hero rows (Dashboard); sm: where numbers are context (Activity Log).
const SIZE_STYLES: Record<MetricCardSize, { card: string; icon: string; value: string; gap: string; footer: string }> = {
  md: {
    card: "p-5",
    icon: "h-9 w-9",
    value: "text-2xl lg:text-3xl",
    gap: "mt-3",
    footer: "mt-3 pt-2.5",
  },
  sm: {
    card: "p-3 sm:p-3.5",
    icon: "h-7 w-7",
    value: "text-xl",
    gap: "mt-1.5",
    footer: "mt-2 pt-1.5",
  },
};

const BADGE_TONE: Record<MetricCardTone, string> = {
  accent: "bg-accent/10 text-accent",
  danger: "bg-danger/10 text-danger",
  warn: "bg-warn/10 text-warn",
  ok: "bg-ok/10 text-ok",
};

export function MetricCard({
  label,
  value,
  badge,
  subLabel,
  icon,
  tone = "accent",
  size = "md",
  loading,
  phoneCompact = false,
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  /** Small pill beside the value, e.g. a trend or status word. */
  badge?: React.ReactNode;
  subLabel?: React.ReactNode;
  icon: React.ReactNode;
  tone?: MetricCardTone;
  size?: MetricCardSize;
  loading?: boolean;
  // Two per row on phones: smaller text and no icon.
  phoneCompact?: boolean;
  onClick?: () => void;
}) {
  const toneStyles = TONE_STYLES[tone];
  const sizeStyles = SIZE_STYLES[size];
  // A cell of MetricGrid's phone panel: no chrome, icon or footer rule.
  const cell = useInStatGroup();
  const small = cell || phoneCompact;

  return (
    <Card
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "group relative flex h-full min-w-0 flex-col overflow-hidden transition-all duration-300",
        sizeStyles.card,
        cell && "max-sm:rounded-none max-sm:border-0 max-sm:shadow-none",
        small && "max-sm:p-3",
        onClick &&
          cn(
            "cursor-pointer hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            toneStyles.ring,
          ),
      )}
    >
      <span
        className={cn(
          "absolute inset-x-0 top-0 h-1 opacity-0 transition-opacity duration-300 group-hover:opacity-100",
          toneStyles.bar,
        )}
        aria-hidden="true"
      />
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "min-w-0 text-xs font-medium text-fg/55 transition-colors group-hover:text-fg/70",
            small && "max-sm:truncate max-sm:text-2xs",
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full transition-all duration-300",
            small && "max-sm:hidden",
            sizeStyles.icon,
            toneStyles.icon,
            toneStyles.iconHover,
          )}
        >
          {icon}
        </span>
      </div>

      {loading ? (
        <Skeleton className={cn("h-7 w-20", sizeStyles.gap)} />
      ) : (
        // Wraps rather than clipping a long value plus badge.
        <div className={cn("flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1", sizeStyles.gap, small && "max-sm:mt-1")}>
          <span
            className={cn("min-w-0 truncate font-bold tracking-tight text-fg tabular-nums", sizeStyles.value, small && "max-sm:text-lg")}
          >
            {value}
          </span>
          {badge ? (
            <span
              className={cn(
                "shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-xs font-semibold",
                small && "max-sm:px-1.5 max-sm:text-2xs",
                BADGE_TONE[tone],
              )}
            >
              {badge}
            </span>
          ) : null}
        </div>
      )}

      {loading ? (
        <Skeleton className={cn("h-3 w-28", sizeStyles.gap)} />
      ) : subLabel ? (
        <div
          className={cn(
            "flex items-center justify-between gap-2 border-t border-border text-xs text-fg/50 transition-colors duration-300",
            sizeStyles.footer,
            small && "max-sm:mt-0.5 max-sm:border-0 max-sm:pt-0 max-sm:text-2xs",
            toneStyles.caption,
          )}
        >
          <span className="truncate">{subLabel}</span>
          {onClick ? (
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 -translate-y-0.5 translate-x-0 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:translate-x-0.5 group-hover:opacity-100" />
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
