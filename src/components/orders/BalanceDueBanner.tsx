import { formatCurrencyFromCents } from "@/utils/format";
import { InlineNotice } from "@/components/ui/InlineNotice";

export function BalanceDueBanner({ amount }: { amount: number }) {
  return (
    <InlineNotice variant="warn" className="font-semibold">
      Balance Due: {formatCurrencyFromCents(amount)}
    </InlineNotice>
  );
}
