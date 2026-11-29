import { Lightbulb } from "lucide-react";
import { Image } from "@/components/ui/Image";
import type { HelpStep } from "@/types/help";

interface HelpStepListProps {
  steps: HelpStep[];
}

/** Numbered steps, each with text, an optional screenshot and a tip. */
export function HelpStepList({ steps }: HelpStepListProps) {
  return (
    <ol className="space-y-8">
      {steps.map((step, i) => (
        <li key={step.title} className="flex gap-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-fg">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-3">
            <h2 className="pt-1 text-base font-semibold text-fg">{step.title}</h2>
            {step.body.split(/\n{2,}/).map((para) => (
              <p key={para} className="text-sm leading-relaxed text-fg/75">
                {para}
              </p>
            ))}
            {step.image && (
              <a href={step.image} target="_blank" rel="noreferrer" className="block">
                <Image
                  src={step.image}
                  alt={step.imageAlt ?? step.title}
                  className="h-auto w-full rounded-xl border border-border shadow-card"
                />
              </a>
            )}
            {step.tip && (
              <p className="flex items-start gap-2 rounded-lg bg-accent/10 px-3 py-2 text-xs leading-relaxed text-fg/80">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                {step.tip}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
