import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface ChartTooltipRow {
  label: ReactNode;
  value: ReactNode;
  /** CSS colour (usually a theme var) for the series dot. */
  color?: string;
}

interface ChartTooltipCardProps {
  title: ReactNode;
  rows: ChartTooltipRow[];
  /** Breakdown rows shown under a divider, e.g. per-channel splits. */
  detailRows?: ChartTooltipRow[];
  className?: string;
}

function renderRow({ label, value, color }: ChartTooltipRow, i: number) {
  return (
    <div key={i} className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-1.5 text-fg/60">
        {color ? <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" /> : null}
        {label}
      </span>
      <span className="font-medium tabular-nums text-fg">{value}</span>
    </div>
  );
}

// Shared body for recharts `content` render functions.
export function ChartTooltipCard({ title, rows, detailRows, className }: ChartTooltipCardProps) {
  return (
    <div className={cn("min-w-40 space-y-1 rounded-md border border-border bg-card px-3 py-2.5 text-xs shadow-lg", className)}>
      <div className="mb-1.5 border-b border-border pb-1.5 font-semibold text-fg">{title}</div>
      {rows.map(renderRow)}
      {detailRows?.length ? (
        <div className="mt-1.5 space-y-1 border-t border-border pt-1.5">
          {detailRows.map(renderRow)}
        </div>
      ) : null}
    </div>
  );
}
