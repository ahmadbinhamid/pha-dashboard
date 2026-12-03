import { z } from "zod";

export const editableUnitPriceFormSchema = z.object({
  amount: z.string().refine(
    (s) => {
      const n = Number(s);
      return Number.isFinite(n) && n > 0;
    },
    { message: "Enter a valid price" },
  ),
});
export type EditableUnitPriceFormValues = z.infer<typeof editableUnitPriceFormSchema>;

// Blank counts as "0", like Number(value); only NaN/negative rejected.
export const editableDiscountFormSchema = z.object({
  amount: z.string().refine(
    (s) => {
      const n = Number(s);
      return Number.isFinite(n) && n >= 0;
    },
    { message: "Enter a valid discount" },
  ),
});
export type EditableDiscountFormValues = z.infer<typeof editableDiscountFormSchema>;
