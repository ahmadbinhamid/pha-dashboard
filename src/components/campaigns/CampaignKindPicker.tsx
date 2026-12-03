import { OptionTile } from "@/components/ui/OptionTile";
import { CAMPAIGN_KIND_OPTIONS } from "@/config/campaigns";
import type { CampaignKind } from "@/types/campaign";

interface CampaignKindPickerProps {
  value: CampaignKind;
  onChange: (kind: CampaignKind) => void;
  disabled?: boolean;
}

/** One-off vs recurring, as two described tiles rather than bare labels. */
export function CampaignKindPicker({ value, onChange, disabled }: CampaignKindPickerProps) {
  return (
    <div role="radiogroup" aria-label="Campaign type" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {CAMPAIGN_KIND_OPTIONS.map((o) => (
        <OptionTile
          key={o.value}
          selected={value === o.value}
          onSelect={() => onChange(o.value)}
          disabled={disabled}
          className="flex flex-col justify-start px-4 py-3 pr-9"
        >
          <span className="block text-sm font-medium text-fg">{o.label}</span>
          <span className="mt-0.5 block text-xs text-fg/60">{o.description}</span>
        </OptionTile>
      ))}
    </div>
  );
}
