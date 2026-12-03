import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface MetricGridProps {
  // Columns on wide screens; phones get two from the xs breakpoint up.
  columns?: 3 | 4 | 5;
  className?: string;
  children: ReactNode;
}

// The odd card out on two-column phones spans the row instead of half of it.
const COLUMNS: Record<NonNullable<MetricGridProps["columns"]>, string> = {
  3: "sm:grid-cols-3 xs:max-sm:[&>*:last-child:nth-child(odd)]:col-span-2",
  4: "lg:grid-cols-4 xs:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2",
  5: "lg:grid-cols-5 xs:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2",
};

/** Row of headline metric cards; two-up on phones so they don't stack. */
export function MetricGrid({ columns = 4, className, children }: MetricGridProps) {
  return <div className={cn("grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-4", COLUMNS[columns], className)}>{children}</div>;
}
