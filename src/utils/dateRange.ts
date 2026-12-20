// Shared so every "what period" label agrees across date-filtered pages.

import { SYDNEY_TZ } from "@/utils/timezone";

// yyyy-mm-dd; no filter is `{}`, not empty strings, so unset isn't a date.
export interface DateRangeValue {
  from?: string;
  to?: string;
}

export function formatIsoLabel(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

function formatLongLabel(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

// No filter: the caller picks the label, e.g. "Last 14 days" or "All time".
export function formatDateRangeLabel(range: DateRangeValue, placeholder = "Select range") {
  if (!range.from || !range.to) return placeholder;
  return `${formatIsoLabel(range.from)} – ${formatLongLabel(range.to)}`;
}

// Local calendar fields; toISOString() goes via UTC and can shift the day.
export function toIsoDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string) {
  return new Date(`${iso}T00:00:00`);
}

// Shared so a preset button and a page's initial filter can't drift apart.
export function getPresetRange(days: number): Required<DateRangeValue> {
  // The server reports in Sydney days, whatever this device's clock says.
  const to = parseIsoDate(new Intl.DateTimeFormat("en-CA", { timeZone: SYDNEY_TZ }).format(new Date()));
  const from = new Date(to);
  from.setDate(to.getDate() - (days - 1));
  return { from: toIsoDate(from), to: toIsoDate(to) };
}

// A round trip also rejects impossible days such as 2026-02-31.
function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toIsoDate(parseIsoDate(value)) === value;
}

/** A range from raw URL text; `{}` unless both days are real and in order. */
export function toDateRange(from: string | null, to: string | null): DateRangeValue {
  return isIsoDate(from) && isIsoDate(to) && from <= to ? { from, to } : {};
}
