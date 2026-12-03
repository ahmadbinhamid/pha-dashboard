import { z } from "zod";

// String, not z.coerce.number(), to match the controlled <input> value type.
export const setStockFormSchema = z.object({
  stock_count: z.string().refine(
    (s) => {
      const n = parseInt(s, 10);
      return !Number.isNaN(n) && n >= 0;
    },
    { message: "Enter a valid stock count" },
  ),
  reason: z.string(),
});

export type SetStockFormValues = z.infer<typeof setStockFormSchema>;
