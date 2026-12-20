import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { EyeOff, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { DASHBOARD_WIDGETS, WIDGET_SIZE_LABEL } from "@/config/dashboardWidgets";
import { cn } from "@/utils/cn";
import type { DashboardWidgetKey, PlacedWidget, WidgetSize } from "@/types/dashboard";

interface SortableWidgetProps {
  widget: PlacedWidget;
  className: string;
  onResize: (key: DashboardWidgetKey, size: WidgetSize) => void;
  onHide: (key: DashboardWidgetKey) => void;
  children: ReactNode;
}

/** A widget being arranged: drag handle, size and hide above its preview. */
export function SortableWidget({ widget, className, onResize, onHide, children }: SortableWidgetProps) {
  const { key, size } = widget;
  const { label, sizes } = DASHBOARD_WIDGETS[key];
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging, isOver, activeIndex, index } = useSortable({ id: key });
  // Which side of this widget the dragged one will land on.
  const dropSide = isOver && !isDragging ? (activeIndex < index ? "after" : "before") : null;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative flex min-w-0 flex-col rounded-2xl border border-dashed border-accent/40 bg-accent/5 p-1.5",
        isDragging && "opacity-40",
        className,
      )}
    >
      {dropSide ? (
        <span className={cn("absolute inset-y-0 z-10 w-1 rounded-full bg-accent", dropSide === "after" ? "-right-2.5" : "-left-2.5")} aria-hidden="true" />
      ) : null}
      <div className="flex items-center gap-1 pb-1.5">
        <Button
          ref={setActivatorNodeRef}
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Move ${label}`}
          className="h-8 min-w-0 flex-1 cursor-grab touch-none justify-start gap-1.5 px-1.5 text-xs active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4 shrink-0 text-fg/50" />
          <span className="truncate">{label}</span>
        </Button>
        {/* Phones stack everything, so size only matters on wide screens. */}
        <SingleSelect
          size="sm"
          aria-label={`${label} size`}
          className="h-8 min-w-0 text-xs max-lg:hidden"
          options={sizes.map((value) => ({ value, label: WIDGET_SIZE_LABEL[value] }))}
          value={size}
          onChange={(value) => onResize(key, value as WidgetSize)}
        />
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-fg/50" aria-label={`Hide ${label}`} title="Hide" onClick={() => onHide(key)}>
          <EyeOff className="h-4 w-4" />
        </Button>
      </div>
      <div className="pointer-events-none min-h-0 flex-1" inert>
        {children}
      </div>
    </div>
  );
}
