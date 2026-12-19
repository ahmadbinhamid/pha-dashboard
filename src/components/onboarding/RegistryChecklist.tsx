import { Checkbox } from "@/components/ui/Checkbox";
import type { RegistryOption } from "@/types/onboarding";

interface RegistryChecklistProps {
  options: RegistryOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  error?: string;
}

/** Tick-list of registry modules or integrations, as served by the API. */
export function RegistryChecklist({ options, selected, onChange, disabled, error }: RegistryChecklistProps) {
  const toggle = (key: string, on: boolean) =>
    onChange(on ? [...selected, key] : selected.filter((k) => k !== key));

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <div key={option.key} className="rounded-lg border border-border bg-card px-3 py-3">
            <Checkbox
              id={`registry-${option.key}`}
              label={option.name}
              description={option.description}
              checked={selected.includes(option.key)}
              onChange={(e) => toggle(option.key, e.target.checked)}
              disabled={disabled}
            />
          </div>
        ))}
      </div>
      {error ? (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
