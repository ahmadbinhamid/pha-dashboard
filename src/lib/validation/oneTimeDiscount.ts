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

const VALUE_FIELD = {
  fixed: numberField("Amount off", LIMITS.amountMin, LIMITS.amountMax),
  percent: numberField("Percentage off", LIMITS.percentMin, LIMITS.percentMax),
};

export const generateOneTimeDiscountSchema = z
  .object({
    minimum_spend: z.union([z.literal(""), numberField("Minimum spend", 0, LIMITS.minSpendMax)]),
    discount_type: z.enum(["fixed", "percent"]),
    value: z.string(),
    customer_email: z.union([z.literal(""), emailSchema]),
  })
  .superRefine(({ discount_type, value }, ctx) => {
    const result = VALUE_FIELD[discount_type].safeParse(value);
    if (result.success) return;
    ctx.addIssue({ code: "custom", path: ["value"], message: result.error.issues[0].message });
  });

export type GenerateOneTimeDiscountValues = z.infer<typeof generateOneTimeDiscountSchema>;

export const sendDiscountEmailSchema = z.object({
  email: z.string().trim().min(1, "Customer email is required").pipe(emailSchema),
});

export type SendDiscountEmailValues = z.infer<typeof sendDiscountEmailSchema>;
