import { useState } from "react";
import { FileText, Package, Trash2 } from "lucide-react";
import { Image } from "@/components/ui/Image";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/Tooltip";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { useCart } from "@/context/cart";
import { formatCurrency } from "@/utils/format";
import type { CartItem } from "@/types/cart";

interface CartItemRowProps {
  item: CartItem;
  // Only Review Order shows per-line discounts; the basket doesn't.
  discountValue?: string;
  onDiscountChange?: (value: string) => void;
  lineTotal?: number; // dollars, post-discount; defaults to unit_price*qty
}

// Two rows: a single line only fit Review Order, not the narrow Basket.
export function CartItemRow({ item, discountValue, onDiscountChange, lineTotal }: CartItemRowProps) {
  const { removeItem, setQuantity, setItemNote } = useCart();
  const [noteOpen, setNoteOpen] = useState(!!item.note);
  const showDiscount = onDiscountChange !== undefined;
  const total = lineTotal ?? item.unit_price * item.quantity;

  return (
    <div className="flex gap-3 px-5 py-3.5">
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xs border border-border bg-bg-2">
        {item.image_url ? (
          <Image src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Package className="h-4 w-4 text-fg/25" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="truncate font-medium text-fg">{item.name}</div>
              </TooltipTrigger>
              <TooltipContent side="top">{item.name}</TooltipContent>
            </Tooltip>
            {item.is_custom && (
              <Badge variant="muted" className="mt-0.5">
                Custom
              </Badge>
            )}
            {noteOpen ? (
              <Input
                value={item.note ?? ""}
                onChange={(e) => setItemNote(item.key, e.target.value)}
                placeholder="Add a note for this product…"
                size="sm"
                className="mt-1"
                autoFocus={!item.note}
              />
            ) : (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setNoteOpen(true)}
                className="mt-0.5 h-auto gap-1 rounded-xs p-0 text-xs font-normal text-fg/45 hover:bg-transparent hover:text-fg/70"
              >
                <FileText className="h-3 w-3" />
                Add note
              </Button>
            )}
          </div>

          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => removeItem(item.key)}>
            <Trash2 className="h-3.5 w-3.5 text-danger" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <QuantityStepper value={item.quantity} max={item.max_quantity} onChange={(q) => setQuantity(item.key, q)} />
            {showDiscount && (
              <div className="flex items-center gap-1.5">
                <Label htmlFor={`discount-${item.key}`} className="text-3xs uppercase tracking-wider text-fg/40">
                  Disc.
                </Label>
                <Input
                  id={`discount-${item.key}`}
                  type="number"
                  min={0}
                  step="0.01"
                  value={discountValue ?? ""}
                  onChange={(e) => onDiscountChange?.(e.target.value)}
                  placeholder="0.00"
                  size="sm"
                  className="w-20"
                />
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-xs text-fg/45">
              {item.quantity}× {formatCurrency(item.unit_price)}
            </div>
            <div className="font-semibold text-fg">{formatCurrency(total)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
