import { Badge } from "@/components/ui/Badge";
import { EditCustomItemButton } from "@/components/orders/EditCustomItemButton";
import { AUTHENTICITY_LABEL, CONDITION_LABEL } from "@/config/productOptions";
import type { OrderItem } from "@/types/orders";

interface OrderItemDetailsProps {
  item: OrderItem;
  orderId: string;
  version: number;
  canEditDetails: boolean;
}

/** A line's name, custom flag, condition chips and note. */
export function OrderItemDetails({ item, orderId, version, canEditDetails }: OrderItemDetailsProps) {
  return (
    <>
      <div className="flex min-w-0 items-center gap-2">
        <div className="truncate font-medium text-fg">{item.name}</div>
        {item.is_custom && (
          <Badge variant="muted" className="shrink-0 px-1.5 py-0.5 text-3xs font-medium">
            Custom
          </Badge>
        )}
        {item.is_custom && canEditDetails && <EditCustomItemButton orderId={orderId} version={version} item={item} />}
      </div>
      {(item.condition || item.authenticity) && (
        <div className="mt-1 flex gap-1">
          {item.condition && (
            <Badge variant="outline" className="px-1.5 py-0.5 text-3xs font-medium">
              {CONDITION_LABEL[item.condition]}
            </Badge>
          )}
          {item.authenticity && (
            <Badge variant="outline" className="px-1.5 py-0.5 text-3xs font-medium">
              {AUTHENTICITY_LABEL[item.authenticity]}
            </Badge>
          )}
        </div>
      )}
      {item.note && (
        <div className="mt-1 rounded-xs bg-bg-2 px-2 py-1 text-xs text-fg/55" title={item.note}>
          <p className="line-clamp-2 wrap-anywhere">{item.note}</p>
        </div>
      )}
    </>
  );
}
