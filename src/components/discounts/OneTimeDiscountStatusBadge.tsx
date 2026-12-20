import { Badge } from "@/components/ui/Badge";
import { ONE_TIME_DISCOUNT_STATUS_CONFIG } from "@/config/discounts";
import type { OneTimeDiscountStatus } from "@/types/discount";

export function OneTimeDiscountStatusBadge({ status }: { status: OneTimeDiscountStatus }) {
  const { label, variant } = ONE_TIME_DISCOUNT_STATUS_CONFIG[status];
  return <Badge variant={variant}>{label}</Badge>;
}
