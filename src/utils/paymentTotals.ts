import type { OrderPaymentSummary } from "@/types/orders";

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

// Mirrors paymentStatus.js#getAmountOwed: credit notes are never re-billed.
export function getBalanceDue(orderTotal: number, payments: OrderPaymentSummary[]): number {
  return Math.max(0, orderTotal - getTotalRefunded(payments) - getTotalPaid(payments));
}
