import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/config/access";

export const registerFormSchema = z.object({
  company_name: z.string().trim().min(1, "Company name is required"),
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
