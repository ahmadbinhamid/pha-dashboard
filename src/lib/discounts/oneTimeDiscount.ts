import type { OneTimeDiscount, OneTimeDiscountUser } from "@/types/discount";
import { formatCurrency } from "@/utils/format";

export const personName = (user: OneTimeDiscountUser | null) =>
  user ? `${user.first_name} ${user.last_name}`.trim() || user.email : "—";

/** e.g. "$10.00 off" or "10% off". */
export const discountAmount = (d: OneTimeDiscount) =>
  d.discount_type === "fixed" ? `${formatCurrency(d.amount_off ?? 0)} off` : `${d.percent_off}% off`;

/** The set minimum, or "None". */
export const minimumSpend = (d: OneTimeDiscount) => (d.minimum_spend ? formatCurrency(d.minimum_spend) : "None");

/** One sentence on what the code does; a $ code also needs that much spent. */
export function describeOneTimeDiscount(d: OneTimeDiscount) {
  const least = Math.max(d.minimum_spend, d.amount_off ?? 0);
  return least ? `${discountAmount(d)} orders of ${formatCurrency(least)} or more.` : `${discountAmount(d)} any order.`;
}
