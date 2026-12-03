import { EditableItemDiscount } from "@/components/orders/EditableItemDiscount";
import { EditableUnitPrice } from "@/components/orders/EditableUnitPrice";
import { OrderItemDetails } from "@/components/orders/OrderItemDetails";
import { OrderItemQuantityStepper } from "@/components/orders/OrderItemQuantityStepper";
import { RemoveOrderItemButton } from "@/components/orders/RemoveOrderItemButton";
import { formatCurrencyFromCents, getExclusiveUnitPrice } from "@/utils/format";
import type { OrderItem } from "@/types/orders";

interface OrderItemCardProps {
  item: OrderItem;
  itemIndex: number;
  orderId: string;
  version: number;
  editable: boolean;
  canEditDetails: boolean;
  // The last line can't be removed.
  removable: boolean;
}

/** One order line laid out for phones, where the 7-column table can't fit. */
export function OrderItemCard({ item, itemIndex, orderId, version, editable, canEditDetails, removable }: OrderItemCardProps) {
  const lineTotal = item.unit_price * item.quantity - item.discount_amount;
  const line = { orderId, version, itemIndex, item };

  return (
    <li className="space-y-2.5 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 text-sm">
          <OrderItemDetails item={item} orderId={orderId} version={version} canEditDetails={canEditDetails} />
        </div>
        <span className="shrink-0 text-sm font-semibold text-fg tabular-nums">{formatCurrencyFromCents(lineTotal)}</span>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg/55">
        {item.sku ? <span className="font-mono">{item.sku}</span> : null}
        {item.sku ? <span aria-hidden="true">·</span> : null}
        <span className="inline-flex items-center gap-1">
          {editable ? <EditableUnitPrice {...line} /> : formatCurrencyFromCents(getExclusiveUnitPrice(item.unit_price))}
          <span>ex GST each</span>
        </span>
        {item.unit_price_updated_at ? <span className="text-warn">· price edited</span> : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-fg/55">
          {editable ? <OrderItemQuantityStepper orderId={orderId} version={version} item={item} /> : <span>Qty {item.quantity}</span>}
          {editable ? (
            <span className="inline-flex items-center gap-1">
              Discount <EditableItemDiscount {...line} />
            </span>
          ) : item.discount_amount > 0 ? (
            <span>Discount -{formatCurrencyFromCents(item.discount_amount)}</span>
          ) : null}
        </div>
        {editable ? <RemoveOrderItemButton orderId={orderId} version={version} item={item} disabled={!removable} /> : null}
      </div>
    </li>
  );
}
