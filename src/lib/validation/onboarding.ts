import { z } from "zod";

// String, not z.coerce.number(), to match the controlled <input> value type.
const employeeCount = z.string().refine(
  (s) => {
    const n = Number(s);
    return s.trim() !== "" && Number.isInteger(n) && n >= 1;
  },
  { message: "Enter how many people work in the business" },
);

export const onboardingFormSchema = z.object({
  business_name: z.string().trim().min(2, "Business name is required"),
  contact_name: z.string().trim().min(1, "Contact person is required"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  phone: z.string().trim().min(6, "Enter a contact phone number"),
  address: z.string().trim().min(5, "Enter the business address"),
  employee_count: employeeCount,
  notes: z.string().max(2000, "Keep this under 2,000 characters"),
  requested_modules: z.array(z.string()).min(1, "Choose at least one module"),
  requested_integrations: z.array(z.string()),
});

export type OnboardingFormValues = z.infer<typeof onboardingFormSchema>;
