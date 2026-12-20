import { Link2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ChatStockResult } from "@/types/chat";

interface SelectedStockChipsProps {
  items: ChatStockResult[];
  onRemove: (id: string) => void;
}

/** Stock attached to the reply being written, each removable. */
export function SelectedStockChips({ items, onRemove }: SelectedStockChipsProps) {
  return (
    <ul className="flex flex-wrap gap-1.5 px-3 pt-3" aria-label="Stock links to send">
      {items.map((item) => (
        <li
          key={item._id}
          className="flex max-w-full items-center gap-1.5 rounded-full border border-border bg-bg-2 py-0.5 pl-2.5 pr-1 text-2xs text-fg"
        >
          <Link2 className="h-3 w-3 shrink-0 text-fg/50" />
          <span className="truncate">{item.sku ? `${item.sku} · ${item.title}` : item.title}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-5 w-5 shrink-0 rounded-full"
            aria-label={`Remove ${item.sku ?? item.title}`}
            onClick={() => onRemove(item._id)}
          >
            <X className="h-3 w-3" />
          </Button>
        </li>
      ))}
    </ul>
  );
}
