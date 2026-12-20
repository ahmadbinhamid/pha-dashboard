// How each report column type reads on screen, as in the PDF.

import { formatCurrencyFromCents } from "@/utils/format";
import { SYDNEY_TZ } from "@/utils/timezone";
import type { ReportCellValue, ReportColumnType } from "@/types/reports";

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function formatReportDate(value: string) {
  // A bare day has no timezone; midnight local keeps it on that day.
  const date = new Date(DAY_ONLY.test(value) ? `${value}T00:00:00` : value);
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(DAY_ONLY.test(value) ? {} : { timeZone: SYDNEY_TZ }),
  });
}

export function formatReportCell(value: ReportCellValue, type: ReportColumnType) {
  if (value === null || value === undefined || value === "") return "—";
  if (type === "money") return formatCurrencyFromCents(Number(value));
  if (type === "percent") return `${Number(value).toFixed(1)}%`;
  if (type === "number") return Number(value).toLocaleString("en-AU");
  if (type === "date") return formatReportDate(String(value));
  return String(value);
}

export const isNumericColumn = (type: ReportColumnType) => type === "money" || type === "percent" || type === "number";
