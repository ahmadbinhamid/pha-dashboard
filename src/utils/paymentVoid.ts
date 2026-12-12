import type { Payment } from "@/types/payment";

// Mirrors payment-void.service.js; refunds must be voided before the payment.
export function isVoidablePayment(payment: Pick<Payment, "provider" | "status" | "amount_refunded">): boolean {
  return payment.provider === "manual" && payment.status === "succeeded" && payment.amount_refunded === 0;
}
