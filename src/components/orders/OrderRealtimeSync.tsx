import { useOrderRealtime } from "@/hooks/useOrderRealtime";

/** Keeps order, payment and dashboard screens live across the app. */
export function OrderRealtimeSync() {
  useOrderRealtime();
  return null;
}
