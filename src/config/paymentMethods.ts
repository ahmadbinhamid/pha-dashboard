import type { OrderPaymentChoice, PaymentMethod, PaymentMethodFilter } from "@/types/payment";

// Mirrors the API's PAYMENT_VOID_REASON_MAX.
export const PAYMENT_VOID_REASON_MAX = 300;

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  online_transfer: "Online Transfer",
  efpos: "EFPOS",
};

export const ORDER_PAYMENT_CHOICE_LABEL: Record<OrderPaymentChoice, string> = {
  ...PAYMENT_METHOD_LABEL,
  payment_link: "Payment Link (Stripe)",
};

export const PAYMENT_METHOD_FILTER_LABEL: Record<PaymentMethodFilter, string> = {
  stripe: "Card (Stripe)",
  ebay: "eBay",
  ...PAYMENT_METHOD_LABEL,
};
