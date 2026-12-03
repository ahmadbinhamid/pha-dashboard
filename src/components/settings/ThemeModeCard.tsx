import { Check } from "lucide-react";
import { cn } from "@/utils/cn";
import { ThemeModePreview } from "@/components/settings/ThemeModePreview";
import type { ThemeMode } from "@/hooks";

// Theme tile; literal colours so the dark preview stays dark in light mode.
export function ThemeModeCard({
  mode,
  label,
  description,
  icon,
  selected,
  onSelect,
}: {
  mode: ThemeMode;
  label: string;
  description: string;
  icon: React.ReactNode;
  selected: boolean;
  onSelect: (mode: ThemeMode) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(mode)}
      className={cn(
        "rounded-xl border-2 p-4 text-left transition-all",
        selected ? "border-accent bg-accent/5 ring-2 ring-accent/20" : "border-border hover:border-fg/20",
      )}
    >
      <div className="mb-3 h-28 w-full overflow-hidden rounded-lg border border-border shadow-inner">
        <ThemeModePreview mode={mode} />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0">{icon}</span>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-fg">{label}</h3>
            <p className="truncate text-3xs text-fg/50">{description}</p>
          </div>
        </div>
        {selected ? (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg">
            <Check className="h-3 w-3" />
          </span>
        ) : null}
      </div>
    </button>
  );
}
