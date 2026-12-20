import { z } from "zod";
import { REPORT_RECIPIENTS_MAX, REPORT_SCHEDULE_NAME_MAX } from "@/config/reports";
import type { ReportFormat, ReportKey } from "@/types/reports";

export const reportScheduleFormSchema = z.object({
  name: z.string().trim().min(1, "Give this report a name").max(REPORT_SCHEDULE_NAME_MAX),
  reports: z.array(z.custom<ReportKey>()).min(1, "Pick at least one report"),
  formats: z.array(z.custom<ReportFormat>()).min(1, "Pick at least one file type"),
  recipients: z
    .array(z.string())
    .min(1, "Add at least one email address")
    .max(REPORT_RECIPIENTS_MAX, `Up to ${REPORT_RECIPIENTS_MAX} people`)
    .superRefine((emails, ctx) => {
      const bad = emails.find((email) => !z.string().email().safeParse(email).success);
      if (bad) ctx.addIssue({ code: "custom", message: `"${bad}" isn't a valid email address` });
    }),
  frequency: z.enum(["daily", "weekly", "monthly"]),
  weekday: z.string(),
  monthDay: z.string(),
  sendTime: z.string().min(1, "Pick a time"),
});

export type ReportScheduleFormValues = z.infer<typeof reportScheduleFormSchema>;
