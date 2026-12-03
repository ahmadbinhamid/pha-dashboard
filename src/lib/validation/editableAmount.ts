import { z } from "zod";

// Blank counts as "0", like Number(value); only NaN/negative rejected.
export const editableAmountFormSchema = z.object({
  amount: z.string().refine(
    (s) => {
      const n = Number(s);
      return Number.isFinite(n) && n >= 0;
    },
    { message: "Enter a valid amount" },
  ),
});

export type EditableAmountFormValues = z.infer<typeof editableAmountFormSchema>;
