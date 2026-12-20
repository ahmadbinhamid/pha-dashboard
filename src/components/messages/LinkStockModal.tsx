import { useState } from "react";
import { Package, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { Image } from "@/components/ui/Image";
import { Input } from "@/components/ui/Input";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import { useChatStockSearch } from "@/hooks/useChat";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { SEARCH_DEBOUNCE_MS } from "@/config/pagination";
import { STOCK_AVAILABILITY_BADGE } from "@/config/chat";
import type { ChatStockResult } from "@/types/chat";

interface LinkStockModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Already attached to the reply, so shown as picked and locked.
  attachedIds: string[];
  remaining: number;
  onAdd: (items: ChatStockResult[]) => void;
}

const vehicleLine = (r: ChatStockResult) => [r.year, r.make, r.model].filter(Boolean).join(" ");

export function LinkStockModal({ open, onOpenChange, attachedIds, remaining, onAdd }: LinkStockModalProps) {
  const [input, setInput] = useState("");
  const [picked, setPicked] = useState<ChatStockResult[]>([]);
  const search = useDebouncedValue(input.trim(), SEARCH_DEBOUNCE_MS);
  const { results, isFetching } = useChatStockSearch(search);

  const attached = new Set(attachedIds);
  const pickedIds = new Set(picked.map((p) => p._id));
  const full = picked.length >= remaining;

  function reset() {
    setInput("");
    setPicked([]);
  }

  function toggle(item: ChatStockResult) {
    setPicked((prev) => (pickedIds.has(item._id) ? prev.filter((p) => p._id !== item._id) : [...prev, item]));
  }

  // "Add another" keeps the picker open for a second search.
  function add(close: boolean) {
    onAdd(picked);
    reset();
    if (close) onOpenChange(false);
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <ModalContent className="max-w-xl">
        <ModalHeader>
          <ModalTitle>Add link stock</ModalTitle>
          <ModalDescription>
            Search by stock number to share live storefront listings. Up to {remaining} more in this reply.
          </ModalDescription>
        </ModalHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/40" />
          <Input
            autoFocus
            className="pl-9"
            placeholder="Stock number, make or model…"
            aria-label="Search stock"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>

        <div className="mt-3 max-h-80 min-h-32 overflow-y-auto">
          {!search ? (
            <EmptyState icon={Search} title="Find stock to share" description="Type a stock number to start." />
          ) : isFetching && !results.length ? (
            <ListSkeleton rows={4} thumb />
          ) : !results.length ? (
            <EmptyState icon={Package} title="No stock found" description={`Nothing matches "${search}".`} />
          ) : (
            <ul className="divide-y divide-border">
              {results.map((item) => {
                const isAttached = attached.has(item._id);
                const checked = isAttached || pickedIds.has(item._id);
                const availability = STOCK_AVAILABILITY_BADGE[item.stock_status];
                return (
                  <li key={item._id} className="flex items-center gap-3 py-2.5">
                    <Checkbox
                      checked={checked}
                      disabled={!item.shareable || isAttached || (!checked && full)}
                      onChange={() => toggle(item)}
                      aria-label={`Select ${item.sku ?? item.title}`}
                    />
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-bg-2">
                      {item.image_url ? (
                        <Image src={item.image_url} alt="" fill />
                      ) : (
                        <Package className="absolute inset-0 m-auto h-4 w-4 text-fg/40" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {item.sku && <span className="shrink-0 text-xs font-semibold text-fg">{item.sku}</span>}
                        <span className="truncate text-xs text-fg/70">{item.title}</span>
                      </div>
                      {vehicleLine(item) && <p className="truncate text-2xs text-fg/55">{vehicleLine(item)}</p>}
                      {!item.shareable && item.share_block_message && (
                        <p className="text-2xs text-danger">{item.share_block_message}</p>
                      )}
                    </div>
                    <Badge variant={availability.variant} className="shrink-0 px-2 py-0.5 text-2xs">
                      {availability.label}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <ModalFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="secondary" disabled={!picked.length} onClick={() => add(false)}>
            Add another
          </Button>
          <Button type="button" disabled={!picked.length} onClick={() => add(true)}>
            Add{picked.length ? ` (${picked.length})` : ""}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
