import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { cn } from "@/utils/cn";
import { formatReportCell, isNumericColumn } from "@/utils/reportFormat";
import type { ReportDetail } from "@/types/reports";

/** Any report's rows, with its totals pinned under them. */
export function ReportTable({ report }: { report: ReportDetail }) {
  const { columns, rows, totals } = report;
  return (
    <div className="max-h-[70vh] overflow-auto">
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-bg-2">
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.key} className={cn(isNumericColumn(c.type) && "text-right")}>
                {c.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              {columns.map((c, columnIndex) => (
                <TableCell
                  key={c.key}
                  className={cn(
                    "py-2.5",
                    isNumericColumn(c.type) ? "text-right whitespace-nowrap tabular-nums" : "max-w-72 truncate",
                    c.type === "date" && "whitespace-nowrap",
                    columnIndex === 0 && "font-semibold",
                    isNumericColumn(c.type) && Number(row[c.key]) < 0 && "text-danger",
                  )}
                >
                  {formatReportCell(row[c.key], c.type)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {totals ? (
          <tfoot className="sticky bottom-0 bg-bg-2">
            <TableRow className="border-t border-border">
              {columns.map((c, i) => (
                <TableCell key={c.key} className={cn("py-2.5 font-bold whitespace-nowrap", isNumericColumn(c.type) && "text-right tabular-nums")}>
                  {totals[c.key] !== undefined ? formatReportCell(totals[c.key], c.type) : i === 0 ? "Total" : ""}
                </TableCell>
              ))}
            </TableRow>
          </tfoot>
        ) : null}
      </Table>
    </div>
  );
}
