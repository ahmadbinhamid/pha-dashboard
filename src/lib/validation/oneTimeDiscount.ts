import { z } from "zod";
import { ONE_TIME_DISCOUNT_LIMITS as LIMITS } from "@/config/discounts";

const emailSchema = z.string().trim().email("Enter a valid email address");

// Inputs stay strings so an empty field shows its own message, not NaN.
const numberField = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((v) => Number.isFinite(Number(v)), `${label} must be a number`)
    .refine((v) => Number(v) >= min && Number(v) <= max, `${label} must be between ${min} and ${max}`)
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), "Use at most 2 decimal places");

export const generateOneTimeDiscountSchema = z.object({
  minimum_spend: numberField("Minimum spend", 0, LIMITS.minSpendMax),
  percent_off: numberField("Percentage off", LIMITS.percentMin, LIMITS.percentMax),
  customer_email: z.union([z.literal(""), emailSchema]),
});

export type GenerateOneTimeDiscountValues = z.infer<typeof generateOneTimeDiscountSchema>;

export const sendDiscountEmailSchema = z.object({
  email: z.string().trim().min(1, "Customer email is required").pipe(emailSchema),
});

export type SendDiscountEmailValues = z.infer<typeof sendDiscountEmailSchema>;
