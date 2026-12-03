import { z } from "zod";

// Only countries COUNTRY_CURRENCY maps; others silently fall back to USD.
export const GOOGLE_TARGET_COUNTRIES = [
  { value: "AU", label: "Australia (AUD)" },
  { value: "US", label: "United States (USD)" },
  { value: "GB", label: "United Kingdom (GBP)" },
  { value: "NZ", label: "New Zealand (NZD)" },
  { value: "CA", label: "Canada (CAD)" },
] as const;

// merchantId is picked or typed when accounts.list isn't usable.
export const googleCompleteConnectFormSchema = z.object({
  merchantId: z.string().trim().min(1, "Choose (or enter) a Merchant Center account"),
  targetCountry: z.string().trim().min(1, "Target country is required"),
  feedLabel: z.string().trim().optional(),
  contentLanguage: z.string().trim().optional(),
});

export type GoogleCompleteConnectFormValues = z.infer<typeof googleCompleteConnectFormSchema>;
