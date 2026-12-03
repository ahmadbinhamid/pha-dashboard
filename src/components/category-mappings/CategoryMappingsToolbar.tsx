import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export type MappingFilter = "all" | "todo";

interface Props {
  mapped: number;
  total: number;
  filter: MappingFilter;
  onFilterChange: (filter: MappingFilter) => void;
  suggestionCount: number;
  onApplySuggestions: () => void;
}

/** Mapping progress, a to-do filter and one-click Google suggestions. */
export function CategoryMappingsToolbar({ mapped, total, filter, onFilterChange, suggestionCount, onApplySuggestions }: Props) {
  const percent = total ? Math.round((mapped / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-xs text-fg/60">
          <span className="font-semibold text-fg">{mapped}</span> of {total} categories mapped
        </p>
        <div className="h-1.5 max-w-xs overflow-hidden rounded-full bg-bg-2">
          <div className="h-full rounded-full bg-ok transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {suggestionCount ? (
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={onApplySuggestions}>
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Use {suggestionCount} Google {suggestionCount === 1 ? "suggestion" : "suggestions"}
          </Button>
        ) : null}
        <SegmentedControl
          size="sm"
          ariaLabel="Show categories"
          value={filter}
          onChange={onFilterChange}
          options={[
            { value: "all", label: "All" },
            { value: "todo", label: "Needs mapping" },
          ]}
        />
      </div>
    </div>
  );
}
