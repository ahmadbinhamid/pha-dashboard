import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Ticket } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { Pagination } from "@/components/ui/Pagination";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { GenerateOneTimeDiscountModal } from "@/components/discounts/GenerateOneTimeDiscountModal";
import { OneTimeDiscountDetailModal } from "@/components/discounts/OneTimeDiscountDetailModal";
import { OneTimeDiscountsTable } from "@/components/discounts/OneTimeDiscountsTable";
import { SendDiscountEmailModal } from "@/components/discounts/SendDiscountEmailModal";
import { ONE_TIME_DISCOUNT_FILTERS, ONE_TIME_DISCOUNT_PAGE_SIZE } from "@/config/discounts";
import { PERMISSIONS } from "@/config/permissions";
import { useCopyText } from "@/hooks/useCopyText";
import { useListQuery } from "@/hooks/useListQuery";
import { useDisableOneTimeDiscount, useOneTimeDiscounts } from "@/hooks/useOneTimeDiscounts";
import type { OneTimeDiscount, OneTimeDiscountStatusFilter } from "@/types/discount";

const DEFAULT_FILTERS: { status: OneTimeDiscountStatusFilter } = { status: "all" };
// Prefixed: the shared discounts list sits on the same page.
const LIST_CONFIG = { prefix: "code_", options: { status: ONE_TIME_DISCOUNT_FILTERS } };

/** Storefront › Discounts: single-use codes staff issue to one customer. */
export function OneTimeDiscountsPanel() {
  const navigate = useNavigate();
  const copy = useCopyText();
  const disable = useDisableOneTimeDiscount();
  const { input, setInput, search, filters, filterCount, setFilters, page, setPage } = useListQuery(DEFAULT_FILTERS, LIST_CONFIG);
  const [generating, setGenerating] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [emailing, setEmailing] = useState<OneTimeDiscount | null>(null);
  const [disabling, setDisabling] = useState<OneTimeDiscount | null>(null);

  const { data, isLoading } = useOneTimeDiscounts({
    page,
    limit: ONE_TIME_DISCOUNT_PAGE_SIZE,
    ...(filters.status !== "all" && { status: filters.status }),
    ...(search && { search }),
  });
  const list = data?.data;
  const items = list?.items ?? [];
  const filtered = filterCount > 0 || Boolean(search);

  return (
    <Card>
      <CardHeader
        title="One-time discounts"
        description="Unique codes for one customer. Each works on one paid order, then it's used up."
        right={
          <Can permission={PERMISSIONS.oneTimeDiscounts.create}>
            <Button size="sm" className="gap-1.5" onClick={() => setGenerating(true)}>
              <Plus className="h-4 w-4" />
              Generate One-Time Discount
            </Button>
          </Can>
        }
      />
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <SegmentedControl
          options={ONE_TIME_DISCOUNT_FILTERS}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
          ariaLabel="Filter one-time discounts"
          size="sm"
        />
        <div className="relative w-full sm:max-w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-fg/40" />
          <Input
            size="sm"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search code or email…"
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : items.length ? (
        <>
          <OneTimeDiscountsTable
            items={items}
            onView={(d) => setViewingId(d._id)}
            onCopy={(d) => void copy(d.code, "Code copied")}
            onEmail={setEmailing}
            onDisable={setDisabling}
            onViewOrder={(d) => d.redeemed_order && navigate(`/orders/${d.redeemed_order._id}`)}
          />
          {list && list.totalPages > 1 && (
            <Pagination
              className="border-t border-border px-4 py-3 sm:px-5"
              currentPage={page}
              totalPages={list.totalPages}
              totalItems={list.total}
              itemsPerPage={ONE_TIME_DISCOUNT_PAGE_SIZE}
              onPageChange={setPage}
            />
          )}
        </>
      ) : (
        <EmptyState
          icon={Ticket}
          title={filtered ? "No codes match" : "No one-time discounts yet"}
          description={filtered ? "Try another filter or search." : "Generate a code to reward a single customer."}
          className="py-10"
        />
      )}

      <GenerateOneTimeDiscountModal open={generating} onOpenChange={setGenerating} onSendEmail={setEmailing} />
      <SendDiscountEmailModal discount={emailing} onOpenChange={(open) => !open && setEmailing(null)} />
      <OneTimeDiscountDetailModal discountId={viewingId} onOpenChange={(open) => !open && setViewingId(null)} />
      <ConfirmModal
        open={Boolean(disabling)}
        onOpenChange={(open) => !open && setDisabling(null)}
        title="Disable this code?"
        description={disabling ? `${disabling.code} stops working at checkout. Its history is kept.` : undefined}
        confirmLabel="Disable code"
        tone="danger"
        confirming={disable.isPending}
        onConfirm={() => disabling && disable.mutate(disabling._id, { onSuccess: () => setDisabling(null) })}
      />
    </Card>
  );
}
