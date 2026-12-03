
// A table cell's right-aligned figure, for every numeric column.
export function InvoiceFigure({ children, bold }: { children: React.ReactNode; bold?: boolean }) {
  return (
    <span className={`text-[11px] tabular-nums ${bold ? "font-bold" : ""}`}>
      {children}
    </span>
  );
}
