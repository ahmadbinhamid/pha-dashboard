import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetTitle, SheetDescription } from "@/components/ui/Sheet";
import { getInventoryHistory } from "@/lib/api/inventory";
import type { InventoryRecord } from "@/types/inventory";
import { InventoryHistoryRow } from "@/components/inventory/InventoryHistoryRow";

interface InventoryHistorySheetProps {
  item: InventoryRecord | null;
  onOpenChange: (open: boolean) => void;
}

export function InventoryHistorySheet({ item, onOpenChange }: InventoryHistorySheetProps) {
  const { data, isLoading } = useQuery({
    queryKey: ["inventory-history", item?._id],
    queryFn: () => getInventoryHistory(item!._id),
    enabled: !!item,
    // Audit log must be fresh on open; overrides app-wide 5-minute staleTime.
    staleTime: 0,
    refetchOnMount: "always",
  });
  const entries = data?.data ?? [];

  const description = item
    ? [item.product?.title, item.variant?.display_name, item.location?.name].filter(Boolean).join(" · ")
    : undefined;

  return (
    <Sheet open={!!item} onOpenChange={onOpenChange}>
      {item && (
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Stock History</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </SheetHeader>

          <SheetBody>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-3 border-b border-border py-3">
                    <div className="h-8 w-8 shrink-0 animate-pulse rounded-md bg-bg-2" />
                    <div className="flex-1 space-y-1.5">
                      <div className="flex justify-between">
                        <div className="h-3.5 w-20 animate-pulse rounded-xs bg-bg-2" />
                        <div className="h-3.5 w-10 animate-pulse rounded-xs bg-bg-2" />
                      </div>
                      <div className="h-3 w-24 animate-pulse rounded-xs bg-bg-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <History className="h-6 w-6 text-fg/25" />
                <p className="text-sm text-fg/45">No stock changes recorded yet.</p>
              </div>
            ) : (
              <div>
                {entries.map((entry) => (
                  <InventoryHistoryRow key={entry._id} entry={entry} />
                ))}
              </div>
            )}
          </SheetBody>
        </SheetContent>
      )}
    </Sheet>
  );
}
