import { z } from "zod";

// Shared Zod field rules, also used via .safeParse() in non-RHF forms.

// Coerces form strings; Number("-") is NaN, which naive <= 0 checks let pass.
export function priceSchema(label = "Price") {
  return z.coerce
    .number({ error: `${label} must be a number` })
    .refine((n) => Number.isFinite(n), `${label} must be a number`)
    .refine((n) => n > 0, `${label} must be greater than 0`);
}

// Blank allowed, but anything entered must be a valid non-negative number.
export function optionalNonNegativePriceSchema(label = "Price") {
  return z
    .string()
    .trim()
    .refine((s) => s === "" || (Number.isFinite(Number(s)) && Number(s) >= 0), `${label} must be a number 0 or greater`);
}

// "" means unset (year_to: ongoing); year_to can't precede year_from.
export const vehicleYearRangeSchema = z
  .object({
    year_from: z.string(),
    year_to: z.string(),
  })
  .refine((v) => v.year_to === "" || v.year_from !== "", {
    message: "Select a start year before choosing an end year",
    path: ["year_to"],
  })
  .refine((v) => v.year_to === "" || v.year_from === "" || Number(v.year_to) >= Number(v.year_from), {
    message: "End year can't be before the start year",
    path: ["year_to"],
  });

export function validateVehicleYearRange(year_from: string, year_to: string): string | null {
  const result = vehicleYearRangeSchema.safeParse({ year_from, year_to });
  if (result.success) return null;
  return result.error.issues[0]?.message ?? "Invalid year range";
}
