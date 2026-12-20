// Turns a saved or default dashboard arrangement into what this role sees.

import type { DashboardLayout, DashboardWidgetKey, PlacedWidget, WidgetSize } from "../types/dashboard";

const COLUMNS = 12;

interface ArrangeOptions {
  defaults: readonly PlacedWidget[];
  optional: readonly PlacedWidget[];
  span: Record<WidgetSize, number>;
  canSee: (key: DashboardWidgetKey) => boolean;
}

// A row short of widgets (no permission) grows to fill, where a size fits.
function fillRow(row: PlacedWidget[], span: ArrangeOptions["span"]) {
  const sizeOf = (columns: number) => (Object.keys(span) as WidgetSize[]).find((size) => span[size] === columns);
  const used = row.reduce((sum, w) => sum + span[w.size], 0);
  if (used === COLUMNS) return row;
  const isEven = row.every((w) => w.size === row[0].size);
  const even = isEven && row.length > 1 ? sizeOf(COLUMNS / row.length) : undefined;
  if (even) return row.map((w) => ({ ...w, size: even }));
  const last = row[row.length - 1];
  const stretched = sizeOf(span[last.size] + COLUMNS - used);
  return stretched ? [...row.slice(0, -1), { ...last, size: stretched }] : row;
}

function fillRows(widgets: PlacedWidget[], span: ArrangeOptions["span"]) {
  const rows: PlacedWidget[][] = [];
  let used = COLUMNS;
  for (const widget of widgets) {
    if (used + span[widget.size] > COLUMNS) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(widget);
    used += span[widget.size];
  }
  return rows.flatMap((row) => fillRow(row, span));
}

/** Widgets to show in order, and the ones this person could still add. */
export function arrangeWidgets(saved: DashboardLayout | null, { defaults, optional, span, canSee }: ArrangeOptions): DashboardLayout {
  if (!saved) {
    const widgets = fillRows(defaults.filter((w) => canSee(w.key)), span);
    return { widgets, hidden: optional.map((w) => w.key).filter(canSee) };
  }
  const known = new Set([...saved.widgets.map((w) => w.key), ...saved.hidden]);
  // Released since they saved: standard ones appear, optional ones wait.
  const added = defaults.filter((w) => !known.has(w.key));
  const waiting = optional.filter((w) => !known.has(w.key)).map((w) => w.key);
  return {
    widgets: [...saved.widgets, ...added].filter((w) => canSee(w.key)),
    hidden: [...saved.hidden, ...waiting].filter(canSee),
  };
}

/** The list with `key` moved to where `overKey` sits. */
export function moveWidget(widgets: PlacedWidget[], key: string, overKey: string) {
  const from = widgets.findIndex((w) => w.key === key);
  const to = widgets.findIndex((w) => w.key === overKey);
  if (from < 0 || to < 0 || from === to) return widgets;
  const next = widgets.filter((_, i) => i !== from);
  next.splice(to, 0, widgets[from]);
  return next;
}
