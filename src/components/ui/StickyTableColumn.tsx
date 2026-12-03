import * as React from "react";
import { cn } from "@/utils/cn";
import { TableHead, TableCell } from "@/components/ui/Table";
import { ColumnResizeHandle } from "@/components/ui/ColumnResizeHandle";
import { useColumnResize } from "@/hooks/useColumnResize";

// Pinned first column; narrower below sm, since desktop min-w ate phones.
const STICKY_SIZES = {
  // original desktop width -> [mobile min-w/max-w, sm: min-w/max-w]
  32: { head: "min-w-28 sm:min-w-32", cell: "max-w-28 sm:max-w-32" },
  36: { head: "min-w-32 sm:min-w-36", cell: "max-w-32 sm:max-w-36" },
  48: { head: "min-w-36 sm:min-w-48", cell: "max-w-36 sm:max-w-48" },
  52: { head: "min-w-40 sm:min-w-52", cell: "max-w-40 sm:max-w-52" },
  56: { head: "min-w-44 sm:min-w-56", cell: "max-w-44 sm:max-w-56" },
  64: { head: "min-w-48 sm:min-w-64", cell: "max-w-48 sm:max-w-64" },
} as const;

type StickyColumnSize = keyof typeof STICKY_SIZES;

interface StickyTableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  size: StickyColumnSize;
  // User-resized px width overrides `size`; omit `onResize` to keep it fixed.
  width?: number;
  onResize?: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
}

const StickyTableHead = React.forwardRef<HTMLTableCellElement, StickyTableHeadProps>(
  ({ size, width, onResize, minWidth = 160, maxWidth = 600, className, style, children, ...props }, ref) => {
    const { elementRef, onMouseDown } = useColumnResize<HTMLTableCellElement>({
      onResize: onResize ?? (() => {}),
      minWidth,
      maxWidth,
      fallbackWidth: width,
    });

    const setRefs = React.useCallback(
      (node: HTMLTableCellElement | null) => {
        elementRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLTableCellElement | null>).current = node;
      },
      [ref, elementRef],
    );

    return (
      <TableHead
        ref={setRefs}
        className={cn(
          "sticky left-0 z-2 sticky-col-header sticky-col-separator-right",
          !width && STICKY_SIZES[size].head,
          className,
        )}
        style={width ? { width, minWidth: width, maxWidth: width, ...style } : style}
        {...props}
      >
        {children}
        {onResize && <ColumnResizeHandle onMouseDown={onMouseDown} />}
      </TableHead>
    );
  },
);
StickyTableHead.displayName = "StickyTableHead";

interface StickyTableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  size: StickyColumnSize;
  // Mirrors the header's resized width so the pinned cell stays aligned.
  width?: number;
  // Same callback as the header's onResize, so any row can be dragged.
  onResize?: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
}

const StickyTableCell = React.forwardRef<HTMLTableCellElement, StickyTableCellProps>(
  ({ size, width, onResize, minWidth = 160, maxWidth = 600, className, style, children, ...props }, ref) => {
    const { elementRef, onMouseDown } = useColumnResize<HTMLTableCellElement>({
      onResize: onResize ?? (() => {}),
      minWidth,
      maxWidth,
      fallbackWidth: width,
    });

    const setRefs = React.useCallback(
      (node: HTMLTableCellElement | null) => {
        elementRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLTableCellElement | null>).current = node;
      },
      [ref, elementRef],
    );

    return (
      <TableCell
        ref={setRefs}
        className={cn(
          "sticky left-0 z-1 sticky-col-cell sticky-col-separator-right",
          !width && STICKY_SIZES[size].cell,
          className,
        )}
        style={width ? { width, minWidth: width, maxWidth: width, ...style } : style}
        {...props}
      >
        {children}
        {onResize && <ColumnResizeHandle onMouseDown={onMouseDown} />}
      </TableCell>
    );
  },
);
StickyTableCell.displayName = "StickyTableCell";

export { StickyTableHead, StickyTableCell };
