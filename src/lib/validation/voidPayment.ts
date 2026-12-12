import { z } from "zod";
import { PAYMENT_VOID_REASON_MAX } from "@/config/paymentMethods";

export const voidPaymentFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Say why this payment is being voided")
    .max(PAYMENT_VOID_REASON_MAX, `Keep the reason under ${PAYMENT_VOID_REASON_MAX} characters`),
});

export type VoidPaymentFormValues = z.infer<typeof voidPaymentFormSchema>;
