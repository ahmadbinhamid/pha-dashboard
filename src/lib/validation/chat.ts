import { z } from "zod";

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const hoursRow = z
  .object({
    day: z.number().int().min(0).max(6),
    open: z.string().regex(HHMM, "Use HH:MM"),
    close: z.string().regex(HHMM, "Use HH:MM"),
  })
  .refine((h) => h.open < h.close, { message: "Closing must be after opening", path: ["close"] });

export const chatSettingsFormSchema = z.object({
  enabled: z.boolean(),
  bot_name: z.string().trim().min(1, "Give the assistant a name").max(60),
  greeting: z.string().trim().min(1, "Write a greeting").max(300),
  offline_message: z.string().trim().min(1, "Write an offline message").max(300),
  availability_mode: z.enum(["hours", "staff_online", "always"]),
  timezone: z.string().min(1),
  hours: z.array(hoursRow).max(21),
  email_offline_replies: z.boolean(),
});

export type ChatSettingsFormValues = z.infer<typeof chatSettingsFormSchema>;
