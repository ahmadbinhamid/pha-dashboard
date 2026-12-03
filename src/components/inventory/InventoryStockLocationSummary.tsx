import { cn } from "@/utils/cn";

interface InventoryStockLocationSummaryProps {
  locationName: string;
  currentLabel?: string;
  current: number;
  /** Adds a "-> next" column, e.g. Adjust Stock's resulting count. */
  next?: number;
  nextLabel?: string;
}

// Location/stock info box shared by Adjust Stock and Set Stock.
export function InventoryStockLocationSummary({
  locationName,
  currentLabel = "Current",
  current,
  next,
  nextLabel = "New",
}: InventoryStockLocationSummaryProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xs border border-border bg-bg-2/40 p-3">
      <div>
        <p className="text-xs text-fg/45">Location</p>
        <p className="text-sm font-medium text-fg">{locationName}</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-xs text-fg/45">{currentLabel}</p>
          <p className="text-lg font-semibold text-fg">{current}</p>
        </div>
        {next !== undefined && (
          <>
            <span className="text-fg/30">→</span>
            <div className="text-right">
              <p className="text-xs text-fg/45">{nextLabel}</p>
              <p className={cn("text-lg font-semibold", next < 0 ? "text-danger" : "text-fg")}>{next}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
