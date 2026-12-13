import { z } from "zod";
import type { EmailDesign } from "@/types/campaign";
import type { AutomationKindMeta } from "@/types/automation";

export const automationFormSchema = (meta: AutomationKindMeta) =>
  z.object({
    delay: z
      .number({ message: `Enter a number of ${meta.unit}` })
      .int()
      .min(meta.min, `At least ${meta.min} ${meta.unit}`)
      .max(meta.max, `At most ${meta.max} ${meta.unit}`),
    subject: z.string().trim().min(1, "Add a subject line").max(200),
    preheader: z.string().trim().max(200),
    design: z.custom<EmailDesign>(),
  });

export type AutomationFormValues = z.infer<ReturnType<typeof automationFormSchema>>;
