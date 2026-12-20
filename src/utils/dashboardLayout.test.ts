import test from "node:test";
import assert from "node:assert/strict";
import { arrangeWidgets, moveWidget } from "./dashboardLayout.ts";
import type { DashboardWidgetKey, PlacedWidget, WidgetSize } from "../types/dashboard.ts";

const span: Record<WidgetSize, number> = { quarter: 3, third: 4, half: 6, wide: 8, full: 12 };
const defaults: PlacedWidget[] = [
  { key: "sales_today", size: "quarter" },
  { key: "refunds", size: "quarter" },
  { key: "low_stock", size: "quarter" },
  { key: "pending_orders", size: "quarter" },
  { key: "order_volume", size: "wide" },
  { key: "channels", size: "third" },
];
const optional: PlacedWidget[] = [{ key: "slow_stock", size: "third" }];
const see = (...without: DashboardWidgetKey[]) => ({ defaults, optional, span, canSee: (k: DashboardWidgetKey) => !without.includes(k) });
const brief = (widgets: PlacedWidget[]) => widgets.map((w) => `${w.key}:${w.size}`);

test("the default layout, with extras offered but off", () => {
  const { widgets, hidden } = arrangeWidgets(null, see());
  assert.deepEqual(widgets, defaults);
  assert.deepEqual(hidden, ["slow_stock"]);
});

test("a role missing widgets still gets full rows", () => {
  const { widgets } = arrangeWidgets(null, see("refunds", "channels"));
  assert.deepEqual(brief(widgets), ["sales_today:third", "low_stock:third", "pending_orders:third", "order_volume:full"]);
});

test("a saved layout keeps its order and sizes, and gains new widgets", () => {
  const saved = { widgets: [{ key: "channels" as const, size: "half" as const }, { key: "refunds" as const, size: "quarter" as const }], hidden: ["low_stock" as const, "order_volume" as const, "pending_orders" as const] };
  const { widgets, hidden } = arrangeWidgets(saved, see("refunds"));
  assert.deepEqual(brief(widgets), ["channels:half", "sales_today:quarter"]);
  assert.deepEqual(hidden, ["low_stock", "order_volume", "pending_orders", "slow_stock"]);
});

test("moving works in both directions and ignores a drop on itself", () => {
  const keys = (w: PlacedWidget[]) => w.map((x) => x.key);
  assert.deepEqual(keys(moveWidget(defaults, "sales_today", "low_stock")).slice(0, 3), ["refunds", "low_stock", "sales_today"]);
  assert.deepEqual(keys(moveWidget(defaults, "low_stock", "sales_today")).slice(0, 3), ["low_stock", "sales_today", "refunds"]);
  assert.equal(moveWidget(defaults, "refunds", "refunds"), defaults);
});
