import type { GuestOrder } from "@/types/orders";

type PaidFields = Pick<GuestOrder, "payment_status" | "amount_due">;

// Not fulfilment: an order handed over before payment still owes money.
export function isGuestOrderPaid(order: PaidFields | undefined): boolean {
  if (!order) return false;
  return order.payment_status === "paid" || order.amount_due <= 0;
}
