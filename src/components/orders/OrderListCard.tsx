import { ChevronRight } from "lucide-react";
import Link from "@/components/ui/Link";
import { OrderChannelBadge } from "@/components/orders/OrderChannelBadge";
import { OrderOverdueBadge } from "@/components/orders/OrderOverdueBadge";
import { OrderPaymentStatusBadge } from "@/components/orders/OrderPaymentStatusBadge";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { isOrderOverdue } from "@/lib/orders/overdue";
import { cn } from "@/utils/cn";
import { formatCurrencyFromCents, formatInvoiceNumber } from "@/utils/format";
import type { Order } from "@/types/orders";

/** One order as a tappable row, for phones where the table can't fit. */
export function OrderListCard({ order }: { order: Order }) {
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const { company_name, name } = order.customer;

  return (
    <li>
      <Link
        href={`/orders/${order._id}`}
        className={cn(
          "flex items-center gap-3 px-4 py-3 transition-colors outline-none! focus-visible:bg-bg-2",
          isOrderOverdue(order) ? "bg-danger/5 active:bg-danger/10" : "active:bg-bg-2",
        )}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-fg">
                {formatInvoiceNumber(order.invoice_number_prefix, order.invoice_number)}
              </span>
              <OrderChannelBadge channel={order.channel} />
            </div>
            <span className="shrink-0 text-sm font-semibold text-fg tabular-nums">{formatCurrencyFromCents(order.total)}</span>
          </div>
          <p className="truncate text-xs text-fg/65">{company_name ? `${company_name} · ${name}` : name}</p>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <OrderStatusBadge status={order.fulfillment_status} />
              <OrderPaymentStatusBadge status={order.payment_status} />
              <OrderOverdueBadge order={order} />
            </div>
            <span className="shrink-0 text-2xs text-fg/50">
              {new Date(order.created_at).toLocaleDateString()} · {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-fg/30" />
      </Link>
    </li>
  );
}
