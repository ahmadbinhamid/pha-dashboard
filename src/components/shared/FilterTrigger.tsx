import * as React from "react";
import { ListFilter } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { cn } from "@/utils/cn";

interface FilterTriggerProps extends ButtonProps {
  activeCount: number;
  // Icon at every width, sized to sit beside a search box.
  iconOnly?: boolean;
}

/** Opens a list's filters; the badge counts the ones applied. */
export const FilterTrigger = React.forwardRef<HTMLButtonElement, FilterTriggerProps>(function FilterTrigger(
  { activeCount, iconOnly = false, className, ...props },
  ref,
) {
  const label = activeCount ? `Filters, ${activeCount} applied` : "Filters";
  return (
    <Button
      ref={ref}
      type="button"
      variant="secondary"
      size={iconOnly ? "icon" : "sm"}
      className={cn(
        "shrink-0",
        iconOnly ? "relative" : "max-xs:relative max-xs:w-9 max-xs:px-0",
        activeCount > 0 && "ring-accent/40 text-accent",
        className,
      )}
      aria-label={label}
      title={iconOnly ? label : undefined}
      {...props}
    >
      <ListFilter className={iconOnly ? "h-4 w-4" : "h-3.5 w-3.5"} />
      {!iconOnly && <span className="max-xs:sr-only">Filters</span>}
      {activeCount > 0 && (
        <span
          className={cn(
            "flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-3xs font-semibold text-accent-fg",
            iconOnly ? "absolute -right-1 -top-1" : "max-xs:absolute max-xs:-right-1 max-xs:-top-1",
          )}
        >
          {activeCount}
        </span>
      )}
    </Button>
  );
});
