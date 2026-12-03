import { cn } from "@/utils/cn";

// Parent must be `relative` (or `sticky`) for the handle to sit correctly.
export function ColumnResizeHandle({
  onMouseDown,
  className,
}: {
  onMouseDown: (e: React.MouseEvent) => void;
  className?: string;
}) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize column"
      onMouseDown={(e) => {
        // A resize drag must never register as a click on the row it sits in.
        e.stopPropagation();
        onMouseDown(e);
      }}
      className={cn(
        "absolute right-0 top-0 z-10 h-full w-1.5 -translate-x-px cursor-col-resize touch-none select-none hover:bg-accent/40 active:bg-accent/60",
        className,
      )}
    />
  );
}
