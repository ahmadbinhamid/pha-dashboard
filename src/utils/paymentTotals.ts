import type { OrderPaymentSummary, OrderPaymentStatus } from "@/types/orders";

// Mirrors payment.service.js#getTotalPaidForOrder; orders can have many.
export function getTotalPaid(payments: OrderPaymentSummary[]): number {
  return payments
    .filter((p) => p.status === "succeeded")
    .reduce((sum, p) => sum + Math.max(0, p.amount - p.amount_refunded), 0);
}

// Regardless of status: the other half of getTotalPaid, not a separate ledger.
export function getTotalRefunded(payments: OrderPaymentSummary[]): number {
  return payments.reduce((sum, p) => sum + p.amount_refunded, 0);
}

// Due is 0 if paid in full before refunding or fully refunded; else remainder.
export function getBalanceDue(orderTotal: number, payments: OrderPaymentSummary[], paymentStatus?: OrderPaymentStatus): number {
  const netPaid = getTotalPaid(payments);
  const grossPaid = netPaid + getTotalRefunded(payments);
  const wasEverPaidInFull = grossPaid >= orderTotal;
  const isFullyRefunded = paymentStatus === "refunded";
  if (wasEverPaidInFull || isFullyRefunded) return 0;
  return Math.max(0, orderTotal - netPaid);
}
