import type {
  CategoryMappingChange,
  CategoryMappingDraft,
  CategoryMappingOverview,
  MappableCategory,
} from "@/types/categoryMapping";

export type MappingProgress = "mapped" | "partial" | "unmapped";

/** Platforms that must be mapped; fallback ones borrow another's mapping. */
export function requiredPlatformKeys(overview: CategoryMappingOverview): string[] {
  return overview.platforms.filter((p) => !p.fallback_platform).map((p) => p.key);
}

export function toMappingDraft(overview: CategoryMappingOverview): CategoryMappingDraft {
  const draft: CategoryMappingDraft = {};
  for (const category of overview.categories) {
    draft[category._id] = Object.fromEntries(overview.platforms.map((p) => [p.key, { id: "", name: null }]));
  }
  for (const m of overview.mappings) {
    if (draft[m.product_category_id]) draft[m.product_category_id][m.platform] = { id: m.external_category_id, name: m.external_category_name };
  }
  return draft;
}

export function rowProgress(row: CategoryMappingDraft[string] | undefined, required: string[]): MappingProgress {
  const done = required.filter((key) => row?.[key]?.id).length;
  return done === required.length ? "mapped" : done ? "partial" : "unmapped";
}

/** Only cells whose id differs from what's saved. */
export function diffMappingDraft(saved: CategoryMappingDraft, draft: CategoryMappingDraft): CategoryMappingChange[] {
  const changes: CategoryMappingChange[] = [];
  for (const [categoryId, row] of Object.entries(draft)) {
    for (const [platform, cell] of Object.entries(row)) {
      if ((saved[categoryId]?.[platform]?.id ?? "") === cell.id) continue;
      changes.push({
        product_category_id: categoryId,
        platform,
        external_category_id: cell.id || null,
        external_category_name: cell.id ? cell.name : null,
      });
    }
  }
  return changes;
}

/** Fills each blank Google cell with its keyword-matched suggestion. */
export function applyGoogleSuggestions(draft: CategoryMappingDraft, categories: MappableCategory[]): CategoryMappingDraft {
  const next = { ...draft };
  for (const category of categories) {
    const suggestion = category.suggestions.google;
    if (!suggestion?.matched || next[category._id]?.google?.id) continue;
    next[category._id] = { ...next[category._id], google: { id: suggestion.id, name: suggestion.name } };
  }
  return next;
}

export function pendingSuggestionCount(draft: CategoryMappingDraft, categories: MappableCategory[]): number {
  return categories.filter((c) => c.suggestions.google?.matched && !draft[c._id]?.google?.id).length;
}

/** Last segment of a "A > B > C" taxonomy path. */
export function leafName(path: string): string {
  return path.split(" > ").slice(-1)[0];
}
