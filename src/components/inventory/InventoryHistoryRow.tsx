import { formatDateTime, humanizeKey } from "@/utils/format";
import { ArrowUp, ArrowDown, SlidersHorizontal } from "lucide-react";
import type { InventoryHistoryRecord } from "@/types/inventory";

export function InventoryHistoryRow({ entry }: { entry: InventoryHistoryRecord }) {
  const isPositive = entry.adjustment > 0;
  const isZero = entry.adjustment === 0;

  return (
    <div className="flex items-start gap-3 border-b border-border py-3 last:border-0">
      <div
        className={
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-md " +
          (isZero ? "bg-bg-2" : isPositive ? "bg-ok/10" : "bg-danger/10")
        }
      >
        {isZero ? (
          <SlidersHorizontal className="h-4 w-4 text-fg/40" />
        ) : isPositive ? (
          <ArrowUp className="h-4 w-4 text-ok" />
        ) : (
          <ArrowDown className="h-4 w-4 text-danger" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-fg">{humanizeKey(entry.type)}</span>
          <span
            className={
              "text-sm font-semibold tabular-nums " +
              (isZero ? "text-fg/55" : isPositive ? "text-ok" : "text-danger")
            }
          >
            {isPositive ? "+" : ""}
            {entry.adjustment}
          </span>
        </div>

        <p className="mt-0.5 text-xs text-fg/50">
          {entry.stock_before} → {entry.stock_after}
        </p>

        {entry.reason && <p className="mt-0.5 truncate text-xs text-fg/45">{entry.reason}</p>}

        <div className="mt-1 flex items-center justify-between text-3xs text-fg/35">
          <span>{entry.user ? `${entry.user.first_name} ${entry.user.last_name}` : "System"}</span>
          <span>{formatDateTime(entry.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
