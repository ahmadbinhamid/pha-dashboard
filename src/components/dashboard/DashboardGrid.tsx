import { useState } from "react";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { GripVertical } from "lucide-react";
import { DashboardWidget } from "@/components/dashboard/DashboardWidget";
import { SortableWidget } from "@/components/dashboard/SortableWidget";
import { DASHBOARD_WIDGETS } from "@/config/dashboardWidgets";
import type { DashboardData } from "@/hooks/useDashboardData";
import { cn } from "@/utils/cn";
import type { DashboardWidgetKey, PlacedWidget, WidgetSize } from "@/types/dashboard";

interface DashboardGridProps {
  widgets: PlacedWidget[];
  data: DashboardData;
  isEditing: boolean;
  onMove: (key: string, overKey: string) => void;
  onResize: (key: DashboardWidgetKey, size: WidgetSize) => void;
  onHide: (key: DashboardWidgetKey) => void;
}

// Full class strings: Tailwind can't see template-literal ones.
const SPAN_CLASS: Record<WidgetSize, string> = {
  quarter: "lg:col-span-3",
  third: "lg:col-span-4",
  half: "lg:col-span-6",
  wide: "lg:col-span-8",
  full: "lg:col-span-12",
};

// Dense on small screens only, where order matters less than gaps.
const GRID_CLASS = "grid grid-flow-row-dense grid-cols-12 gap-3 sm:gap-4 lg:grid-flow-row";

// Widgets differ in size, so aim by pointer; the keyboard has none.
const detectCollision: CollisionDetection = (args) => (args.pointerCoordinates ? pointerWithin(args) : closestCenter(args));

// Widgets stay put while dragging; a bar marks where the drop lands.
const keepInPlace = () => null;

/** The home page's widgets; in edit mode they can be dragged and resized. */
export function DashboardGrid({ widgets, data, isEditing, onMove, onResize, onHide }: DashboardGridProps) {
  const [dragging, setDragging] = useState<DashboardWidgetKey | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const spanOf = ({ key, size }: PlacedWidget) => cn(DASHBOARD_WIDGETS[key].stat ? "col-span-6" : "col-span-12", SPAN_CLASS[size]);

  if (!isEditing) {
    return (
      <div className={GRID_CLASS}>
        {widgets.map((widget) => (
          <div key={widget.key} data-widget={widget.key} className={cn("min-w-0 *:h-full", spanOf(widget))}>
            <DashboardWidget widget={widget.key} data={data} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      onDragStart={({ active }) => setDragging(active.id as DashboardWidgetKey)}
      onDragCancel={() => setDragging(null)}
      onDragEnd={({ active, over }) => {
        setDragging(null);
        if (over) onMove(String(active.id), String(over.id));
      }}
    >
      <SortableContext items={widgets.map((w) => w.key)} strategy={keepInPlace}>
        <div className={GRID_CLASS}>
          {widgets.map((widget) => (
            <SortableWidget key={widget.key} widget={widget} className={spanOf(widget)} onResize={onResize} onHide={onHide}>
              <DashboardWidget widget={widget.key} data={data} />
            </SortableWidget>
          ))}
        </div>
      </SortableContext>
      <DragOverlay>
        {dragging ? (
          <div className="inline-flex cursor-grabbing items-center gap-2 rounded-xl border border-accent bg-card px-3 py-2 text-sm font-semibold text-fg shadow-lg">
            <GripVertical className="h-4 w-4 text-accent" />
            {DASHBOARD_WIDGETS[dragging].label}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
