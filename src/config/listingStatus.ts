import type { ListingSyncStatus } from "@/types/marketplace";

type BadgeVariant = "default" | "ok" | "warn" | "danger" | "muted" | "outline";

export const LISTING_SYNC_STATUS_CONFIG: Record<ListingSyncStatus, { label: string; variant: BadgeVariant }> = {
  not_listed: { label: "Not Listed", variant: "muted" },
  pending: { label: "Pending", variant: "warn" },
  synced: { label: "Live", variant: "ok" },
  out_of_stock: { label: "Out of Stock", variant: "warn" },
  price_locked: { label: "Price Locked (On Sale)", variant: "warn" },
  error: { label: "Error", variant: "danger" },
};

// Worst-first order, for summarising several listings as one status.
export const LISTING_SYNC_STATUS_SEVERITY: ListingSyncStatus[] = [
  "error",
  "price_locked",
  "pending",
  "out_of_stock",
  "synced",
  "not_listed",
];

// Channel sync ?status= values: no param means failures, "all" opts out.
export const LISTING_FAILURES_STATUS: ListingSyncStatus = "error";
export const LISTING_STATUS_FILTER_ALL = "all";
export type ListingStatusFilter = ListingSyncStatus | typeof LISTING_STATUS_FILTER_ALL;

export const LISTING_DOT_COLOR: Record<string, string> = {
  synced: "bg-ok",
  pending: "bg-warn",
  out_of_stock: "bg-warn",
  price_locked: "bg-warn",
  error: "bg-danger",
  not_listed: "bg-fg/20",
};

// Plain text colour, no pill, so a status doesn't outweigh "Not listed" rows.
export const LISTING_STATUS_TEXT_COLOR: Record<string, string> = {
  synced: "text-ok",
  pending: "text-warn",
  out_of_stock: "text-warn",
  price_locked: "text-warn",
  error: "text-danger",
};
