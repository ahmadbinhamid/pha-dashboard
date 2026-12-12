// "voided": a manual payment recorded by mistake, kept for audit only.
export type PaymentStatus = "pending" | "requires_action" | "succeeded" | "failed" | "canceled" | "voided";

// stripe: API is truth; manual: staff-entered; ebay: eBay collects payment.
export type PaymentProvider = "stripe" | "manual" | "ebay";

// Only for provider "manual"; Stripe is always a card, so null there.
export type PaymentMethod = "cash" | "online_transfer" | "efpos";

// "payment_link" isn't a PaymentMethod: it means send a Stripe Checkout link.
export type OrderPaymentChoice = PaymentMethod | "payment_link";

export interface PaymentOrderSummary {
  _id: string;
  order_number: string;
  order_number_prefix: string;
  invoice_number: string;
  invoice_number_prefix: string;
  customer: { name: string; email: string | null; phone: string | null };
  total: number; // cents
  status: string;
}

export interface Payment {
  _id: string;
  order: PaymentOrderSummary | string;
  provider: PaymentProvider;
  payment_method: PaymentMethod | null;
  stripe_payment_intent_id: string | null;
  amount: number; // cents
  amount_refunded: number; // cents
  currency: string;
  status: PaymentStatus;
  card_brand: string | null;
  card_last4: string | null;
  failure_reason: string | null;
  paid_at: string | null;
  voided_at?: string | null;
  void_reason?: string | null;
  created_at: string;
  updated_at: string;
}

// Re-exported so imports from "@/types/payment" keep working.
export type { RefundReason, RefundStatus, Refund } from "@/types/refund";
import type { Refund } from "@/types/refund";

// Staff member populated onto a payment's audit fields.
export interface PaymentActor {
  _id: string;
  first_name?: string;
  last_name?: string;
}

export interface PaymentDetail extends Payment {
  refunds: Refund[];
  voided_by?: PaymentActor | null;
}

// Card (Stripe), eBay, or one manual method; mirrors the API's method filter.
export type PaymentMethodFilter = "stripe" | "ebay" | PaymentMethod;

// Request shape for GET /payment and /payment/stats.
export interface PaymentListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  method?: string;
  from?: string;
  to?: string;
}

// Over the same filters as the list; all amounts in cents.
export interface PaymentStats {
  collectedCents: number;
  collectedCount: number;
  refundedCents: number;
  refundedCount: number;
  pendingCents: number;
  pendingCount: number;
  failedCount: number;
}
