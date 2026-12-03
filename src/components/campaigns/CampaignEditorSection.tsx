import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { campaignStepId } from "@/lib/campaigns/campaignForm";
import { cn } from "@/utils/cn";
import type { CampaignEditorStep } from "@/types/campaign";

interface CampaignEditorSectionProps {
  step: CampaignEditorStep;
  number: number;
  title: string;
  description?: ReactNode;
  done: boolean;
  right?: ReactNode;
  children?: ReactNode;
}

/** A numbered editor step; the number becomes a tick once it is done. */
export function CampaignEditorSection({ step, number, title, description, done, right, children }: CampaignEditorSectionProps) {
  return (
    <Card id={campaignStepId(step)} className="scroll-mt-6">
      <section aria-labelledby={`${campaignStepId(step)}-title`} className="flex gap-3 px-4 py-5 sm:gap-4 sm:px-6">
        <span
          aria-hidden="true"
          className={cn(
            "mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
            done ? "bg-ok text-ok-fg" : "border border-border bg-bg-2 text-fg/60",
          )}
        >
          {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : number}
        </span>
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={`${campaignStepId(step)}-title`} className="text-sm font-semibold text-fg">
                {title}
              </h2>
              {description ? <p className="mt-0.5 text-xs text-fg/60">{description}</p> : null}
            </div>
            {right ? <div className="shrink-0">{right}</div> : null}
          </div>
          {children}
        </div>
      </section>
    </Card>
  );
}
