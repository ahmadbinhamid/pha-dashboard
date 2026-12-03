import { useState, type ReactNode } from "react";
import { ListFilter } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/Sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/utils/cn";

export interface FilterGroupItem {
  id: string;
  // Shown above the control in the phone sheet; inline dropdowns self-label.
  label: string;
  control: ReactNode;
}

interface FilterGroupProps {
  filters: FilterGroupItem[];
  // How many filters differ from their default; badges the phone button.
  activeCount: number;
  onClear: () => void;
  className?: string;
}

// Matches Tailwind's `sm` breakpoint.
const SM_UP = "(min-width: 40rem)";

/** Toolbar filters: inline above `sm`, a bottom sheet behind a button below. */
export function FilterGroup({ filters, activeCount, onClear, className }: FilterGroupProps) {
  const inline = useMediaQuery(SM_UP);
  const [open, setOpen] = useState(false);

  if (inline) {
    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        {filters.map((filter) => (
          <div key={filter.id} className="contents">
            {filter.control}
          </div>
        ))}
      </div>
    );
  }

  const label = activeCount ? `Filters, ${activeCount} applied` : "Filters";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className={cn("shrink-0 max-xs:relative max-xs:w-9 max-xs:px-0", activeCount > 0 && "ring-accent/40 text-accent")}
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        <ListFilter className="h-3.5 w-3.5" />
        <span className="max-xs:sr-only">Filters</span>
        {activeCount > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-3xs font-semibold text-accent-fg max-xs:absolute max-xs:-right-1 max-xs:-top-1">
            {activeCount}
          </span>
        )}
      </Button>
      <SheetContent side="bottom" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-4">
          {filters.map((filter) => (
            <div key={filter.id} className="space-y-1.5">
              <p className="text-xs font-medium text-fg/60">{filter.label}</p>
              <div className="*:w-full">{filter.control}</div>
            </div>
          ))}
        </SheetBody>
        <SheetFooter className="justify-between">
          <Button type="button" variant="ghost" size="sm" disabled={!activeCount} onClick={onClear}>
            Clear all
          </Button>
          <Button type="button" size="sm" className="px-6" onClick={() => setOpen(false)}>
            Done
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
