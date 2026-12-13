import type { ComponentType, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";

interface CampaignTemplateTileProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  onClick: () => void;
  // The "Blank" tile reads quieter than real templates.
  subtle?: boolean;
  // A picture of the design; without one the icon fills that space.
  preview?: ReactNode;
}

/** One pickable template in the template chooser. */
export function CampaignTemplateTile({ icon: Icon, title, description, onClick, subtle, preview }: CampaignTemplateTileProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      className={cn(
        "group h-full w-full flex-col items-stretch justify-start gap-0 overflow-hidden bg-card p-0 text-left font-normal hover:border-accent/60",
        subtle && "border-dashed bg-transparent",
      )}
    >
      <span className="block border-b border-border transition-opacity group-hover:opacity-90">
        {preview ?? (
          <span className="flex h-40 items-center justify-center bg-bg-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Icon className="h-5 w-5" />
            </span>
          </span>
        )}
      </span>
      <span className="block min-w-0 whitespace-normal p-3">
        <span className="block text-sm font-medium text-fg">{title}</span>
        <span className="mt-0.5 block text-xs text-fg/55">{description}</span>
      </span>
    </Button>
  );
}
