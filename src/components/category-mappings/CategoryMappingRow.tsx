import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { EbayCategoryInput } from "@/components/listings/platforms/ebay/EbayCategoryInput";
import { leafName, type MappingProgress } from "@/lib/categoryMappings/mappingDraft";
import { cn } from "@/utils/cn";
import type { CategoryMappingDraft, CategoryMappingOverview, ChannelCategoryOption, MappableCategory } from "@/types/categoryMapping";

interface Props {
  category: MappableCategory;
  parentName?: string;
  platforms: CategoryMappingOverview["platforms"];
  row: CategoryMappingDraft[string];
  // Saved names, so a mapped eBay cell opens showing its category.
  savedRow: CategoryMappingDraft[string] | undefined;
  progress: MappingProgress;
  googleCategories: ChannelCategoryOption[];
  onChange: (platform: string, id: string, name: string | null) => void;
}

const PROGRESS: Record<MappingProgress, { dot: string; label: string }> = {
  mapped: { dot: "bg-ok", label: "Mapped" },
  partial: { dot: "bg-warn", label: "Partly mapped" },
  unmapped: { dot: "bg-fg/20", label: "Not mapped" },
};

/** One product category's default category on each channel. */
export function CategoryMappingRow({ category, parentName, platforms, row, savedRow, progress, googleCategories, onChange }: Props) {
  function renderCell(key: string, name: string, fallback?: string) {
    const value = row[key]?.id ?? "";
    const label = `${name} category for ${category.name}`;
    if (key === "ebay") {
      return (
        <EbayCategoryInput
          hideLabel
          label={label}
          value={value}
          initialName={savedRow?.[key]?.name}
          onChange={(id, picked) => onChange(key, id, picked ?? row[key]?.name ?? null)}
        />
      );
    }
    if (key === "google" || fallback === "google") {
      const fallbackName = platforms.find((p) => p.key === fallback)?.name ?? fallback;
      const suggestion = key === "google" ? category.suggestions.google : undefined;
      return (
        <div className="flex flex-col gap-1">
          <SingleSelect
            aria-label={label}
            options={[
              { value: "", label: fallback ? `Same as ${fallbackName}` : "Not mapped" },
              // Keep a saved id outside the list selectable instead of blank.
              ...(value && !googleCategories.some((c) => c.id === value)
                ? [{ value, label: row[key]?.name || `Category ${value}` }]
                : []),
              ...googleCategories.map((c) => ({ value: c.id, label: leafName(c.name) })),
            ]}
            value={value}
            onChange={(id) => onChange(key, id, googleCategories.find((c) => c.id === id)?.name ?? null)}
          />
          {suggestion && !value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              title={suggestion.name}
              className="h-6 max-w-full justify-start gap-1 self-start px-1.5 text-2xs font-medium text-accent"
              onClick={() => onChange(key, suggestion.id, suggestion.name)}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {suggestion.matched ? "Use suggested" : "Use general"}: {leafName(suggestion.name)}
              </span>
            </Button>
          ) : null}
        </div>
      );
    }
    return <Input aria-label={label} value={value} onChange={(e) => onChange(key, e.target.value.trim(), null)} placeholder="Category id" />;
  }

  return (
    <div className="grid grid-cols-1 gap-3 py-3 lg:grid-cols-(--mapping-cols) lg:items-start lg:gap-4">
      <div className="flex min-w-0 items-center gap-2.5 lg:min-h-10">
        <span aria-hidden="true" title={PROGRESS[progress].label} className={cn("h-2 w-2 shrink-0 rounded-full", PROGRESS[progress].dot)} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg">{category.name}</p>
          {parentName ? <p className="truncate text-2xs text-fg/50">in {parentName}</p> : null}
          <span className="sr-only">{PROGRESS[progress].label}</span>
        </div>
      </div>
      {platforms.map(({ key, name, fallback_platform }) => (
        <div key={key} className="min-w-0">
          <p className="mb-1 text-xs font-medium text-fg/60 lg:hidden">{name}</p>
          {renderCell(key, name, fallback_platform)}
        </div>
      ))}
    </div>
  );
}
