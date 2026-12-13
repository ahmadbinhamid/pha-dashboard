import { OptionTile } from "@/components/ui/OptionTile";
import { CHAT_AVAILABILITY_OPTIONS } from "@/config/chat";
import type { ChatAvailabilityMode } from "@/types/chat";

interface ChatAvailabilityPickerProps {
  value: ChatAvailabilityMode;
  onChange: (mode: ChatAvailabilityMode) => void;
}

/** When the chat bubble shows the store as online, as three choice cards. */
export function ChatAvailabilityPicker({ value, onChange }: ChatAvailabilityPickerProps) {
  return (
    <div role="radiogroup" aria-label="Show us as online" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {CHAT_AVAILABILITY_OPTIONS.map(({ value: mode, label, description, icon: Icon }) => (
        <OptionTile
          key={mode}
          selected={value === mode}
          onSelect={() => onChange(mode)}
          className="flex items-start gap-3 p-3.5 pr-9 sm:flex-col sm:gap-2.5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-fg">{label}</span>
            <span className="mt-0.5 block text-xs leading-snug text-fg/55">{description}</span>
          </span>
        </OptionTile>
      ))}
    </div>
  );
}
