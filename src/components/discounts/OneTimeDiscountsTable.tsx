import Link from "@/components/ui/Link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { OneTimeDiscountRowActionsMenu } from "@/components/discounts/OneTimeDiscountRowActionsMenu";
import { OneTimeDiscountStatusBadge } from "@/components/discounts/OneTimeDiscountStatusBadge";
import { formatCurrency, formatDateTime } from "@/utils/format";
import { personName } from "@/lib/discounts/oneTimeDiscount";
import type { OneTimeDiscount } from "@/types/discount";

interface OneTimeDiscountsTableProps {
  items: OneTimeDiscount[];
  onView: (d: OneTimeDiscount) => void;
  onCopy: (d: OneTimeDiscount) => void;
  onEmail: (d: OneTimeDiscount) => void;
  onDisable: (d: OneTimeDiscount) => void;
  onViewOrder: (d: OneTimeDiscount) => void;
}

export function OneTimeDiscountsTable({ items, onView, onCopy, onEmail, onDisable, onViewOrder }: OneTimeDiscountsTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-220">
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead className="text-right">Minimum spend</TableHead>
            <TableHead className="text-right">Discount</TableHead>
            <TableHead>Customer email</TableHead>
            <TableHead>Created by</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Redeemed order</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((d) => (
            <TableRow key={d._id}>
              <TableCell>
                <button
                  type="button"
                  onClick={() => onView(d)}
                  className="font-mono text-xs font-semibold text-fg hover:text-accent"
                >
                  {d.code}
                </button>
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatCurrency(d.minimum_spend)}</TableCell>
              <TableCell className="text-right tabular-nums font-medium">{d.percent_off}% off</TableCell>
              <TableCell className="text-fg/60">{d.customer_email ?? "—"}</TableCell>
              <TableCell className="text-fg/60">{personName(d.created_by)}</TableCell>
              <TableCell className="whitespace-nowrap text-fg/55">{formatDateTime(d.created_at)}</TableCell>
              <TableCell>
                <OneTimeDiscountStatusBadge status={d.status} />
              </TableCell>
              <TableCell>
                {d.redeemed_order ? (
                  <Link href={`/orders/${d.redeemed_order._id}`} className="font-medium text-fg hover:text-accent">
                    {d.redeemed_order.number}
                  </Link>
                ) : (
                  <span className="text-fg/40">—</span>
                )}
              </TableCell>
              <TableCell>
                <OneTimeDiscountRowActionsMenu
                  discount={d}
                  onView={() => onView(d)}
                  onCopy={() => onCopy(d)}
                  onEmail={() => onEmail(d)}
                  onDisable={() => onDisable(d)}
                  onViewOrder={() => onViewOrder(d)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
