import { z } from "zod";

// String, not z.coerce.number(), to match the controlled <input> value type.
export const recordReorderFormSchema = z.object({
  quantity: z.string().refine(
    (s) => {
      const n = Number(s);
      return Number.isFinite(n) && Number.isInteger(n) && n > 0;
    },
    { message: "Enter a quantity greater than 0" },
  ),
});

export type RecordReorderFormValues = z.infer<typeof recordReorderFormSchema>;
