// Shapes from /category-mappings.

export interface CategoryMapping {
  _id: string;
  product_category_id: string;
  platform: string;
  external_category_id: string;
  external_category_name: string | null;
  updated_at: string;
}

export interface ChannelCategoryOption {
  id: string;
  name: string;
}

export interface CategorySuggestion extends ChannelCategoryOption {
  // false => generic fallback, not a keyword match.
  matched: boolean;
}

export interface MappableCategory {
  _id: string;
  name: string;
  parent: string | null;
  suggestions: Record<string, CategorySuggestion>;
}

export interface CategoryMappingOverview {
  // fallback_platform: whose mapping applies when this one is unset.
  platforms: { key: string; name: string; fallback_platform?: string }[];
  categories: MappableCategory[];
  mappings: CategoryMapping[];
  google_categories: ChannelCategoryOption[];
}

// Where a listing's effective category came from.
export type CategorySource = "listing" | "mapping" | "fallback_mapping";

export interface MappedCategory {
  id: string;
  name: string | null;
  // fallback_mapping: another platform's mapping (Meta uses Google's).
  source: "mapping" | "fallback_mapping";
  // Set with fallback_mapping: whose mapping supplied it.
  platform?: string;
  product_category_id: string;
}

// Per-platform default for one product (null when unmapped).
export type ProductMappedCategories = Record<string, MappedCategory | null>;

// Settings-page edit state: category id -> platform key -> chosen category.
export type CategoryMappingDraft = Record<string, Record<string, { id: string; name: string | null }>>;

// One row of a bulk save; a null id clears that mapping.
export interface CategoryMappingChange {
  product_category_id: string;
  platform: string;
  external_category_id: string | null;
  external_category_name: string | null;
}

export type MappingFilter = "all" | "todo";
