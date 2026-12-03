import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

interface OrdersEmptyStateProps {
  search: string;
  filtered: boolean;
  onClearFilters: () => void;
}

/** Empty orders list, worded for a search, active filters or no orders. */
export function OrdersEmptyState({ search, filtered, onClearFilters }: OrdersEmptyStateProps) {
  if (filtered) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="No orders match these filters"
        description={search ? `Nothing for "${search}" with the current filters.` : "Try a different combination."}
        action={
          <Button type="button" variant="secondary" size="sm" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
        className="py-20"
      />
    );
  }
  if (search) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="No orders found"
        description={`No results for "${search}". Try a different term.`}
        className="py-20"
      />
    );
  }
  return (
    <EmptyState
      icon={ShoppingCart}
      title="No orders yet"
      description="Orders will appear here once customers check out."
      className="py-20"
    />
  );
}
