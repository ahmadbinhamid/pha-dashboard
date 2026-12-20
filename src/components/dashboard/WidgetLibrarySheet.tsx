import { LayoutDashboard, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/Sheet";
import { StatIcon } from "@/components/ui/StatIcon";
import { DASHBOARD_WIDGETS } from "@/config/dashboardWidgets";
import type { DashboardWidgetKey } from "@/types/dashboard";

interface WidgetLibrarySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  available: DashboardWidgetKey[];
  onAdd: (key: DashboardWidgetKey) => void;
}

/** Widgets not on the dashboard yet, ready to add. */
export function WidgetLibrarySheet({ open, onOpenChange, available, onAdd }: WidgetLibrarySheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Add widgets</SheetTitle>
          <SheetDescription>New widgets go to the top. Drag them where you like.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          {available.length === 0 ? (
            <EmptyState icon={LayoutDashboard} title="Everything is on your dashboard" description="Hide a widget and it will wait for you here." />
          ) : (
            <ul className="space-y-2">
              {available.map((key) => {
                const { label, description, icon } = DASHBOARD_WIDGETS[key];
                return (
                  <li key={key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                    <StatIcon icon={icon} className="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-fg">{label}</p>
                      <p className="text-xs text-fg/55">{description}</p>
                    </div>
                    <Button type="button" variant="secondary" size="sm" aria-label={`Add ${label}`} onClick={() => onAdd(key)}>
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
