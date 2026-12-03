import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/Table";
import { StickyTableHead, StickyTableCell } from "@/components/ui/StickyTableColumn";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { PageHeader } from "@/components/shared/PageHeader";
import { PaymentStatusBadge } from "@/components/payments/PaymentStatusBadge";
import { PaymentDetailDrawer } from "@/components/payments/PaymentDetailDrawer";
import { PaymentRowActionsMenu } from "@/components/payments/PaymentRowActionsMenu";
import { getPayments } from "@/lib/api/payments";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { formatCurrencyFromCents, formatInvoiceNumber } from "@/utils/format";
import type { Payment, PaymentStatus } from "@/types/payment";
import { CreditCard } from "lucide-react";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";

const STATUS_FILTERS: { label: string; value: PaymentStatus | "" }[] = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Succeeded", value: "succeeded" },
  { label: "Failed", value: "failed" },
  { label: "Canceled", value: "canceled" },
];

export default function PaymentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") ?? "";
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const limit = parseInt(searchParams.get("limit") ?? String(DEFAULT_PAGE_SIZE), 10);

  const [selected, setSelected] = useState<Payment | null>(null);

  const setStatus = useCallback(
    (val: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (val) next.set("status", val);
        else next.delete("status");
        next.set("page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (p: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("page", String(p));
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setLimit = useCallback(
    (l: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("limit", String(l));
        next.set("page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["payments", { status, page, limit }],
    queryFn: () => getPayments({ status, page, limit }),
  });

  const payments: Payment[] = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const totalPages = data?.data?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description={total > 0 ? `${total} payment${total !== 1 ? "s" : ""}` : "Stripe payments and refunds"}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <SingleSelect size="sm" options={STATUS_FILTERS} value={status} onChange={setStatus} />
          {isFetching && !isLoading && <span className="text-xs text-fg/40">Updating…</span>}
        </div>

        {isLoading ? (
          <ListSkeleton />
        ) : payments.length === 0 ? (
          <EmptyState icon={CreditCard} title="No payments yet" description="Payments will appear here once customers check out." className="py-20" />
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-180">
              <TableHeader>
                <TableRow>
                  <StickyTableHead size={36}>
                    Invoice #
                  </StickyTableHead>
                  <TableHead className="min-w-44">Customer</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Refunded</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => {
                  const order = typeof payment.order === "object" ? payment.order : null;
                  return (
                    <TableRow
                      key={payment._id}
                      className="group cursor-pointer"
                      onClick={() => setSelected(payment)}
                    >
                      <StickyTableCell size={36} className="truncate font-medium text-fg">
                        {order ? formatInvoiceNumber(order.invoice_number_prefix, order.invoice_number) : "—"}
                      </StickyTableCell>
                      <TableCell className="max-w-52">
                        <div className="truncate text-fg">{order?.customer.name ?? "—"}</div>
                        <div className="truncate text-xs text-fg/50">{order?.customer.email ?? ""}</div>
                      </TableCell>
                      <TableCell className="text-right text-fg">{formatCurrencyFromCents(payment.amount)}</TableCell>
                      <TableCell className="text-right text-fg/60">
                        {payment.amount_refunded > 0 ? formatCurrencyFromCents(payment.amount_refunded) : "—"}
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={payment.status} />
                      </TableCell>
                      <TableCell className="text-right text-fg/60">
                        {new Date(payment.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end">
                          <PaymentRowActionsMenu onView={() => setSelected(payment)} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          itemsPerPage={limit}
          onLimitChange={setLimit}
          isLoading={isFetching}
          onPageChange={setPage}
        />
      </Card>

      {selected && <PaymentDetailDrawer paymentId={selected._id} onClose={() => setSelected(null)} />}
    </div>
  );
}

