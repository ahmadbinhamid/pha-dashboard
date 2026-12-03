import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface FilterGroupProps {
  className?: string;
  children: ReactNode;
}

/** Toolbar filter dropdowns: an even grid on phones, inline above `sm`. */
export function FilterGroup({ className, children }: FilterGroupProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-2 xs:grid-cols-2 max-sm:*:w-full max-sm:*:min-w-0 sm:flex sm:flex-wrap sm:items-center",
        "xs:max-sm:[&>*:last-child:nth-child(odd)]:col-span-2",
        className,
      )}
    >
      {children}
    </div>
  );
}
