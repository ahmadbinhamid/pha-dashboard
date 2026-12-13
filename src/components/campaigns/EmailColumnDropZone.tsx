import type { ReactNode } from "react";
import { useDroppable } from "@dnd-kit/core";
import { BUILDER_COLUMN_DROP_PREFIX } from "@/config/emailBuilder";
import { cn } from "@/utils/cn";

interface EmailColumnDropZoneProps {
  columnsId: string;
  index: number;
  empty: boolean;
  children: ReactNode;
}

/** One column on the canvas; blocks dropped here land inside it. */
export function EmailColumnDropZone({ columnsId, index, empty, children }: EmailColumnDropZoneProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${BUILDER_COLUMN_DROP_PREFIX}${columnsId}:${index}`,
    data: { columnsId, index },
  });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-h-16 rounded-md border border-dashed p-1 transition-colors",
        isOver ? "border-accent bg-accent/5" : "border-border/70",
      )}
    >
      {empty ? (
        <div className="flex h-14 items-center justify-center text-center text-xs text-fg/40">
          Drop a block here
        </div>
      ) : (
        children
      )}
    </div>
  );
}
