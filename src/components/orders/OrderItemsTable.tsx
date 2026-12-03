import { useState } from "react";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/Table";
import { StickyTableHead, StickyTableCell } from "@/components/ui/StickyTableColumn";
import { Badge } from "@/components/ui/Badge";
import { EditableItemDiscount } from "@/components/orders/EditableItemDiscount";
import { EditableUnitPrice } from "@/components/orders/EditableUnitPrice";
import { OrderItemCard } from "@/components/orders/OrderItemCard";
import { OrderItemDetails } from "@/components/orders/OrderItemDetails";
import { OrderItemQuantityStepper } from "@/components/orders/OrderItemQuantityStepper";
import { RemoveOrderItemButton } from "@/components/orders/RemoveOrderItemButton";
import { formatCurrencyFromCents, getExclusiveUnitPrice, getLineGst } from "@/utils/format";
import { GST_LABEL } from "@/config/tax";
import type { OrderItem } from "@/types/orders";

interface OrderItemsTableProps {
  items: OrderItem[];
  orderId: string;
  version: number;
  // Server-decided (edit_block_reason) and the caller's orders.update.
  editable: boolean;
  // Custom line name and chips; orders.update alone, paid orders included.
  canEditDetails: boolean;
}

export function OrderItemsTable({ items, orderId, version, editable, canEditDetails }: OrderItemsTableProps) {
  const [itemColWidth, setItemColWidth] = useState<number | null>(null);

  return (
    <>
      <ul className="divide-y divide-border/60 sm:hidden">
        {items.map((item, i) => (
          <OrderItemCard
            key={item._id ?? i}
            item={item}
            itemIndex={i}
            orderId={orderId}
            version={version}
            editable={editable}
            canEditDetails={canEditDetails}
            removable={items.length > 1}
          />
        ))}
      </ul>
    <div className="hidden max-h-140 overflow-auto sm:block">
      <Table className="min-w-140">
        <TableHeader>
          <TableRow>
            <StickyTableHead
              size={48}
              width={itemColWidth ?? undefined}
              onResize={setItemColWidth}
              className="top-0 z-3"
            >
              Item
            </StickyTableHead>
            <TableHead className="sticky top-0 z-2 sticky-col-header">SKU</TableHead>
            <TableHead className="sticky top-0 z-2 sticky-col-header text-right">Unit Price (ex GST)</TableHead>
            <TableHead className="sticky top-0 z-2 sticky-col-header text-right">{GST_LABEL}</TableHead>
            <TableHead className="sticky top-0 z-2 sticky-col-header text-right">Qty</TableHead>
            <TableHead className="sticky top-0 z-2 sticky-col-header text-right">Discount</TableHead>
            <TableHead className="sticky top-0 z-2 sticky-col-header text-right">Total (inc GST)</TableHead>
            {editable && <TableHead className="sticky top-0 z-2 sticky-col-header" aria-label="Remove" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, i) => (
            <TableRow key={item._id ?? i} className="group">
              <StickyTableCell size={48} width={itemColWidth ?? undefined} onResize={setItemColWidth}>
                <OrderItemDetails item={item} orderId={orderId} version={version} canEditDetails={canEditDetails} />
              </StickyTableCell>
              <TableCell className="text-fg/60">{item.sku ?? "—"}</TableCell>
              <TableCell className="text-right text-fg">
                {editable ? (
                  <EditableUnitPrice orderId={orderId} version={version} itemIndex={i} item={item} />
                ) : (
                  formatCurrencyFromCents(getExclusiveUnitPrice(item.unit_price))
                )}
                {item.unit_price_updated_at && (
                  <div className="mt-1 flex justify-end">
                    <Badge variant="warn" className="whitespace-nowrap px-1.5 py-0.5 text-3xs font-medium">
                      Edited{" "}
                      {new Date(item.unit_price_updated_at).toLocaleDateString("en-AU", {
                        day: "numeric",
                        month: "short",
                      })}
                    </Badge>
                  </div>
                )}
              </TableCell>
              <TableCell className="text-right text-fg/60">
                {formatCurrencyFromCents(getLineGst(item.unit_price))}
              </TableCell>
              <TableCell className="text-right text-fg">
                {editable ? <OrderItemQuantityStepper orderId={orderId} version={version} item={item} /> : item.quantity}
              </TableCell>
              <TableCell className="text-right text-fg/60">
                {editable ? (
                  <EditableItemDiscount orderId={orderId} version={version} itemIndex={i} item={item} />
                ) : item.discount_amount > 0 ? (
                  `-${formatCurrencyFromCents(item.discount_amount)}`
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="text-right font-medium text-fg">
                {formatCurrencyFromCents(item.unit_price * item.quantity - item.discount_amount)}
              </TableCell>
              {editable && (
                <TableCell className="text-right">
                  <RemoveOrderItemButton orderId={orderId} version={version} item={item} disabled={items.length === 1} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
    </>
  );
}
