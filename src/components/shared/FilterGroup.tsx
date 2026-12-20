import { useState, type ReactNode } from "react";
import { FilterTrigger } from "@/components/shared/FilterTrigger";
import { Button } from "@/components/ui/Button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/Sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/utils/cn";

export interface FilterGroupItem {
  id: string;
  // Shown above the control when stacked; inline dropdowns self-label.
  label: string;
  control: ReactNode;
}

interface FilterGroupProps {
  filters: FilterGroupItem[];
  // How many filters differ from their default; badges the button.
  activeCount: number;
  onClear: () => void;
  // Keeps filters behind an icon at every width, for narrow panels.
  collapsed?: boolean;
  className?: string;
}

// Matches Tailwind's `sm` breakpoint.
const SM_UP = "(min-width: 40rem)";

/** Toolbar filters: inline or in a popover above `sm`, a sheet below. */
export function FilterGroup({ filters, activeCount, onClear, collapsed = false, className }: FilterGroupProps) {
  const inline = useMediaQuery(SM_UP);
  const [open, setOpen] = useState(false);

  if (inline && !collapsed) {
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

  const fields = filters.map((filter) => (
    <div key={filter.id} className="space-y-1.5">
      <p className="text-xs font-medium text-fg/60">{filter.label}</p>
      <div className="*:w-full">{filter.control}</div>
    </div>
  ));
  const actions = (
    <>
      <Button type="button" variant="ghost" size="sm" disabled={!activeCount} onClick={onClear}>
        Clear all
      </Button>
      <Button type="button" size="sm" className="px-6" onClick={() => setOpen(false)}>
        Done
      </Button>
    </>
  );

  if (inline) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <FilterTrigger iconOnly activeCount={activeCount} className={className} />
        </PopoverTrigger>
        <PopoverContent align="end" aria-label="Filters" className="w-72">
          <div className="space-y-4 p-4">{fields}</div>
          <div className="flex items-center justify-between border-t border-border p-3">{actions}</div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <FilterTrigger iconOnly={collapsed} activeCount={activeCount} className={className} onClick={() => setOpen(true)} />
      <SheetContent side="bottom" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-4">{fields}</SheetBody>
        <SheetFooter className="justify-between">{actions}</SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
