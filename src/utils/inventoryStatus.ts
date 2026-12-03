import type { StockStatus } from "@/types/inventory";

// The list API lacks per-record stock_status; mirrors Product's server logic.
export function computeInventoryStockStatus(stockCount: number, lowStockThreshold: number): StockStatus {
  if (stockCount <= 0) return "out_of_stock";
  if (stockCount <= lowStockThreshold) return "low_stock";
  return "in_stock";
}
