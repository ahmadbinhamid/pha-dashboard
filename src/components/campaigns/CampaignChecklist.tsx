import { Check } from "lucide-react";
import { campaignStepId } from "@/lib/campaigns/campaignForm";
import { cn } from "@/utils/cn";
import type { CampaignChecklistItem } from "@/types/campaign";

interface CampaignChecklistProps {
  items: CampaignChecklistItem[];
}

function scrollToStep(item: CampaignChecklistItem) {
  document.getElementById(campaignStepId(item.step))?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Steps left before sending; each one jumps to its section. */
export function CampaignChecklist({ items }: CampaignChecklistProps) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => (
        <li key={item.step}>
          <button
            type="button"
            onClick={() => scrollToStep(item)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-compact transition-colors hover:bg-bg-2",
              "outline-none! focus-visible:ring-2 focus-visible:ring-ring",
              item.done ? "text-fg/50" : "text-fg",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                item.done ? "bg-ok text-ok-fg" : "border border-fg/25",
              )}
            >
              {item.done ? <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> : null}
            </span>
            <span className={cn("flex-1", item.done && "line-through decoration-fg/25")}>{item.label}</span>
            <span className="sr-only">{item.done ? "done" : "to do"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
