import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/Table";
import { StickyTableHead, StickyTableCell } from "@/components/ui/StickyTableColumn";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { Input } from "@/components/ui/Input";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { FilterGroup } from "@/components/shared/FilterGroup";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { MetricGrid } from "@/components/dashboard/MetricGrid";
import { PageHeader } from "@/components/shared/PageHeader";
import { PaymentStatusBadge } from "@/components/payments/PaymentStatusBadge";
import { PaymentDetailDrawer } from "@/components/payments/PaymentDetailDrawer";
import { PaymentRowActionsMenu } from "@/components/payments/PaymentRowActionsMenu";
import { getPayments, getPaymentStats } from "@/lib/api/payments";
import { PAYMENT_METHOD_FILTER_LABEL } from "@/config/paymentMethods";
import { getPaymentMethodDisplay } from "@/utils/paymentDisplay";
import type { DateRangeValue } from "@/utils/dateRange";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { formatCurrencyFromCents, formatInvoiceNumber } from "@/utils/format";
import type { Payment, PaymentMethodFilter, PaymentStatus } from "@/types/payment";
import { AlertTriangle, Banknote, Clock, CreditCard, RotateCcw, Search } from "lucide-react";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";

const STATUS_FILTERS: { label: string; value: PaymentStatus | "" }[] = [
  { label: "All Status", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Requires Action", value: "requires_action" },
  { label: "Succeeded", value: "succeeded" },
  { label: "Failed", value: "failed" },
  { label: "Canceled", value: "canceled" },
  { label: "Voided", value: "voided" },
];

const METHOD_FILTERS: { label: string; value: PaymentMethodFilter | "" }[] = [
  { label: "All Methods", value: "" },
  ...(Object.keys(PAYMENT_METHOD_FILTER_LABEL) as PaymentMethodFilter[]).map((value) => ({
    label: PAYMENT_METHOD_FILTER_LABEL[value],
    value,
  })),
];

const FILTER_KEYS = ["status", "method", "from", "to"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

export default function PaymentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const method = searchParams.get("method") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const limit = parseInt(searchParams.get("limit") ?? String(DEFAULT_PAGE_SIZE), 10);

  const [selected, setSelected] = useState<Payment | null>(null);
  const [inputValue, setInputValue] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        if (inputValue === (prev.get("search") ?? "")) return prev;
        const next = new URLSearchParams(prev);
        if (inputValue) next.set("search", inputValue);
        else next.delete("search");
        next.set("page", "1");
        return next;
      }, { replace: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, setSearchParams]);

  // One history entry per change; any filter change returns to page 1.
  const setFilterParams = useCallback(
    (changes: Partial<Record<FilterKey, string | undefined>>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, val] of Object.entries(changes)) {
          if (val) next.set(key, val);
          else next.delete(key);
        }
        next.set("page", "1");
        return next;
      }, { replace: true });
    },
    [setSearchParams],
  );

  const setStatus = useCallback((val: string) => setFilterParams({ status: val }), [setFilterParams]);
  const setMethod = useCallback((val: string) => setFilterParams({ method: val }), [setFilterParams]);
  const setDateRange = useCallback(
    (range: DateRangeValue) => setFilterParams({ from: range.from, to: range.to }),
    [setFilterParams],
  );
  const clearFilters = () => setFilterParams(Object.fromEntries(FILTER_KEYS.map((key) => [key, ""])));
  const activeFilterCount = [status, method, from || to].filter(Boolean).length;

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

  // Shared by the list and the stats cards, so both count the same payments.
  const listFilters = {
    search: search || undefined,
    status: status || undefined,
    method: method || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["payments", { ...listFilters, page, limit }],
    queryFn: () => getPayments({ ...listFilters, page, limit }),
  });

  const { data: statsRes, isLoading: statsLoading } = useQuery({
    queryKey: ["payments", "stats", listFilters],
    queryFn: () => getPaymentStats(listFilters),
    placeholderData: keepPreviousData,
  });
  const stats = statsRes?.data;

  const payments: Payment[] = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const totalPages = data?.data?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description={total > 0 ? `${total} payment${total !== 1 ? "s" : ""}` : "Stripe payments and refunds"}
      />

      <MetricGrid>
        <MetricCard
          size="sm"
          label="Collected"
          value={stats ? formatCurrencyFromCents(stats.collectedCents) : "—"}
          subLabel={stats ? `${stats.collectedCount} succeeded, net of refunds` : undefined}
          icon={<Banknote className="h-4 w-4" />}
          tone="ok"
          loading={statsLoading}
        />
        <MetricCard
          size="sm"
          label="Refunded"
          value={stats ? formatCurrencyFromCents(stats.refundedCents) : "—"}
          subLabel={stats ? `${stats.refundedCount} payment${stats.refundedCount !== 1 ? "s" : ""}` : undefined}
          icon={<RotateCcw className="h-4 w-4" />}
          loading={statsLoading}
        />
        <MetricCard
          size="sm"
          label="Pending"
          value={stats ? formatCurrencyFromCents(stats.pendingCents) : "—"}
          subLabel={stats ? `${stats.pendingCount} awaiting confirmation` : undefined}
          icon={<Clock className="h-4 w-4" />}
          tone={stats && stats.pendingCount > 0 ? "warn" : undefined}
          loading={statsLoading}
          onClick={stats && stats.pendingCount > 0 ? () => setStatus("pending") : undefined}
        />
        <MetricCard
          size="sm"
          label="Failed"
          value={stats ? stats.failedCount : "—"}
          subLabel="Failed or canceled"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={stats && stats.failedCount > 0 ? "danger" : undefined}
          loading={statsLoading}
          onClick={stats && stats.failedCount > 0 ? () => setStatus("failed") : undefined}
        />
      </MetricGrid>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-wrap">
            <div className="relative min-w-0 flex-1 sm:min-w-48 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/40" />
              <Input
                placeholder="Search invoice #, name, business, email…"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="pl-9"
                size="sm"
              />
            </div>
            <FilterGroup
              activeCount={activeFilterCount}
              onClear={clearFilters}
              filters={[
                { id: "status", label: "Status", control: <SingleSelect size="sm" options={STATUS_FILTERS} value={status} onChange={setStatus} /> },
                { id: "method", label: "Method", control: <SingleSelect size="sm" options={METHOD_FILTERS} value={method} onChange={setMethod} /> },
                {
                  id: "dates",
                  label: "Dates",
                  control: (
                    <DateRangePicker
                      value={{ from: from || undefined, to: to || undefined }}
                      onChange={setDateRange}
                      placeholder="All dates"
                      allowClear
                      align="start"
                    />
                  ),
                },
              ]}
            />
            {isFetching && !isLoading && <span className="text-xs text-fg/40 max-sm:hidden">Updating…</span>}
          </div>
        </div>

        {isLoading ? (
          <ListSkeleton />
        ) : payments.length === 0 ? (
          search || activeFilterCount > 0 ? (
            <EmptyState icon={CreditCard} title="No matching payments" description="Try a different search or clear the filters." className="py-20" />
          ) : (
            <EmptyState icon={CreditCard} title="No payments yet" description="Payments will appear here once customers check out." className="py-20" />
          )
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-200">
              <TableHeader>
                <TableRow>
                  <StickyTableHead size={36}>
                    Invoice #
                  </StickyTableHead>
                  <TableHead className="min-w-44">Customer</TableHead>
                  <TableHead>Method</TableHead>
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
                      <TableCell className="whitespace-nowrap text-fg/70">{getPaymentMethodDisplay(payment)}</TableCell>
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

