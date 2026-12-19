import Link from "@/components/ui/Link";
import { CopyField } from "@/components/ui/CopyField";
import { Modal, ModalContent, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SkeletonText } from "@/components/ui/Skeleton";
import { OneTimeDiscountStatusBadge } from "@/components/discounts/OneTimeDiscountStatusBadge";
import { ONE_TIME_DISCOUNT_EVENT_LABEL } from "@/config/discounts";
import { useOneTimeDiscount } from "@/hooks/useOneTimeDiscounts";
import { personName } from "@/lib/discounts/oneTimeDiscount";
import { formatCurrency, formatDateTime } from "@/utils/format";
import { cn } from "@/utils/cn";

interface OneTimeDiscountDetailModalProps {
  discountId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function OneTimeDiscountDetailModal({ discountId, onOpenChange }: OneTimeDiscountDetailModalProps) {
  const { data, isLoading } = useOneTimeDiscount(discountId);
  const d = data?.data;

  return (
    <Modal open={Boolean(discountId)} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-xl">
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            One-time discount
            {d && <OneTimeDiscountStatusBadge status={d.status} />}
          </ModalTitle>
        </ModalHeader>
        {isLoading || !d ? (
          <SkeletonText lines={6} />
        ) : (
          <div className="space-y-5">
            <CopyField value={d.code} />
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              {[
                { label: "Discount", value: `${d.percent_off}% off` },
                { label: "Minimum spend", value: formatCurrency(d.minimum_spend) },
                { label: "Customer email", value: d.customer_email ?? "—" },
                { label: "Created by", value: personName(d.created_by) },
                { label: "Created", value: formatDateTime(d.created_at) },
                {
                  label: "Redeemed order",
                  value: d.redeemed_order ? (
                    <Link href={`/orders/${d.redeemed_order._id}`} className="font-medium hover:text-accent">
                      {d.redeemed_order.number}
                    </Link>
                  ) : (
                    "—"
                  ),
                },
              ].map((row) => (
                <div key={row.label} className="min-w-0">
                  <dt className="text-2xs text-fg/50">{row.label}</dt>
                  <dd className="truncate text-sm text-fg">{row.value}</dd>
                </div>
              ))}
            </dl>
            {d.reserved_order_id && d.status === "available" && (
              <p className="text-xs text-warn">A checkout is holding this code until it's paid or abandoned.</p>
            )}
            <div>
              <h3 className="mb-2 text-xs font-semibold text-fg">History</h3>
              <ol className="space-y-2 border-l border-border pl-4">
                {d.events.map((e, i) => (
                  <li key={`${e.type}-${e.at}-${i}`} className="relative">
                    <span
                      className={cn(
                        "absolute top-1.5 -left-5 h-2 w-2 rounded-full",
                        e.type === "duplicate_use" ? "bg-danger" : "bg-accent",
                      )}
                    />
                    <p className="text-xs font-medium text-fg">{ONE_TIME_DISCOUNT_EVENT_LABEL[e.type]}</p>
                    <p className="text-2xs text-fg/55">
                      {[formatDateTime(e.at), e.by && personName(e.by), e.email, e.note].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
