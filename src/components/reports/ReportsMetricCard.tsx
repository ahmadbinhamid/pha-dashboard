import { TrendingDown, TrendingUp } from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useInStatGroup } from "@/context/statGroup";
import { cn } from "@/utils/cn";

// Categorical --cat-* tones: these KPIs are identities, not status signals.
export type ReportsMetricColorVar =
  | "var(--color-accent)"
  | "var(--color-cat-1)"
  | "var(--color-cat-3)"
  | "var(--color-cat-4)"
  | "var(--color-cat-6)";

export function ReportsMetricCard({
  label,
  value,
  changePct,
  changeLabel = "vs prior period",
  icon,
  colorVar,
  sparkline,
  loading,
  footnote,
}: {
  label: string;
  value: React.ReactNode;
  changePct: number | null;
  changeLabel?: string;
  icon: React.ReactNode;
  colorVar: ReportsMetricColorVar;
  // Real per-day series for the same range, e.g. dailyRevenueCents.
  sparkline: number[];
  loading?: boolean;
  // Caveat under the value, e.g. what a figure leaves out.
  footnote?: React.ReactNode;
}) {
  const isUp = changePct !== null && changePct >= 0;
  const sparklineData = sparkline.map((v) => ({ v }));
  // Inside MetricGrid's phone panel: a borderless cell with no icon.
  const cell = useInStatGroup();

  return (
    <Card
      className={cn(
        "group relative flex min-w-0 flex-col gap-3 overflow-hidden p-3.5 transition-all duration-200 hover:shadow-md sm:p-4",
        cell && "max-sm:gap-1.5 max-sm:rounded-none max-sm:border-0 max-sm:p-3 max-sm:shadow-none",
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 group-hover:bg-[var(--tone)] group-hover:text-white",
              cell && "max-sm:hidden",
            )}
            style={
              {
                "--tone": colorVar,
                color: colorVar,
                backgroundColor: `color-mix(in srgb, ${colorVar} 12%, transparent)`,
              } as React.CSSProperties
            }
          >
            {icon}
          </span>
          <span className={cn("min-w-0 text-xs font-medium text-fg/55", cell && "max-sm:truncate max-sm:text-2xs")}>{label}</span>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-7 w-24" />
      ) : (
        <div>
          <div className={cn("truncate text-lg font-bold tracking-tight text-fg tabular-nums sm:text-xl", cell && "max-sm:text-base")}>
            {value}
          </div>
          {changePct !== null ? (
            <div className={cn("mt-1 flex items-center gap-1 text-2xs font-semibold", isUp ? "text-ok" : "text-danger")}>
              {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              <span>
                {isUp ? "+" : ""}
                {changePct.toFixed(1)}% {changeLabel}
              </span>
            </div>
          ) : (
            <div className={cn("mt-1 truncate text-2xs font-medium text-fg/40", cell && "max-sm:hidden")}>No prior period yet</div>
          )}
          {footnote && <div className="mt-1 text-2xs text-fg/45">{footnote}</div>}
        </div>
      )}

      <div className={cn("-mb-1 h-8 w-full", cell && "max-sm:h-6")}>
        {loading || sparklineData.length < 2 ? null : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparklineData}>
              <Line type="monotone" dataKey="v" stroke={colorVar} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
