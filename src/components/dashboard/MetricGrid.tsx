import type { ReactNode } from "react";
import { StatGroupProvider } from "@/context/statGroup";
import { cn } from "@/utils/cn";

interface MetricGridProps {
  // Columns on wide screens.
  columns?: 1 | 2 | 3 | 4 | 5;
  // Cells per row in the phone panel; 3 suits short values.
  phoneColumns?: 2 | 3;
  className?: string;
  children: ReactNode;
}

const COLUMNS: Record<NonNullable<MetricGridProps["columns"]>, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-5",
};

// gap-px over a border-coloured fill draws the hairlines between cells.
const PHONE_PANEL = "max-sm:gap-px max-sm:overflow-hidden max-sm:rounded-2xl max-sm:border max-sm:border-border max-sm:bg-border max-sm:shadow-card";

/** Headline stats: cards on wide screens, one compact panel on phones. */
export function MetricGrid({ columns = 4, phoneColumns = 2, className, children }: MetricGridProps) {
  return (
    <StatGroupProvider value>
      <div
        className={cn(
          "grid gap-3 sm:gap-4",
          phoneColumns === 3 ? "grid-cols-3" : "grid-cols-2 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2",
          PHONE_PANEL,
          COLUMNS[columns],
          className,
        )}
      >
        {children}
      </div>
    </StatGroupProvider>
  );
}
