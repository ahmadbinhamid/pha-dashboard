import { z } from "zod";

// Mailjet keys are 32-character hex strings, same check as the API.
const mailjetKey = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^[a-f0-9]{32}$/i, `Paste the 32-character ${label} from Mailjet`);

export const mailjetKeysFormSchema = z.object({
  api_key: mailjetKey("API key"),
  secret_key: mailjetKey("secret key"),
});

export type MailjetKeysFormValues = z.infer<typeof mailjetKeysFormSchema>;

export const mailjetSenderFormSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the address campaigns come from"),
  name: z.string().trim().max(100),
});

export type MailjetSenderFormValues = z.infer<typeof mailjetSenderFormSchema>;
