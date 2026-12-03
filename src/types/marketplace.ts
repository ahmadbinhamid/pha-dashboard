import type { PackageDimensions, PackageFormState } from "./product";

export type MarketplacePlatform = "ebay" | "google" | "meta" | "amazon" | "shopify";
export type ListingState = "draft" | "active" | "ended";
export type ListingSyncStatus = "not_listed" | "pending" | "synced" | "out_of_stock" | "price_locked" | "error";

export interface ItemSpecifics {
  brand: string | null;
  mpn: string | null;
  superseded_part_number: string[];
  authenticity: string | null;
  warranty: string | null;
}

export interface FitmentRow {
  make: string;
  model: string;
  model_code: string;
  year_from: number | null;
  year_to: number | null;
}

export interface FitmentRowFormState {
  make: string;
  model: string;
  model_code: string;
  year_from: string;
  year_to: string;
}


export interface MarketplaceListingProduct {
  _id: string;
  title: string;
  slug: string;
  sku: string | null;
  price: number;
  // Populated by the backend; Technical Specifications always reads it live.
  vehicle?: import("@/types/product").ProductVehicle | null;
  additional_fitments?: import("@/types/product").ProductVehicle[];
  // Display fallback when no photo_overrides (as resolvePhotos); never saved.
  attachments?: import("@/types/product").Attachment[];
}

export interface MarketplaceListing {
  _id: string;
  id: string;
  platform: MarketplacePlatform;
  product: string | MarketplaceListingProduct;
  variant:
    | string
    | null
    | {
        _id: string;
        display_name: string;
        sku: string | null;
        // Same display-fallback purpose as MarketplaceListingProduct.attachments.
        attachments?: import("@/types/product").Attachment[];
      };
  title_override: string | null;
  description_override: string | null;
  price_override: number | null;
  photo_overrides: import("@/types/product").Attachment[];
  state: ListingState;
  sync_status: ListingSyncStatus;
  synced_at: string | null;
  sync_error: string | null;
  external_listing_id: string | null;
  external_offer_id: string | null;
  ebay_item_url: string | null;
  // Live listing on the channel, when it has a public URL (eBay today).
  external_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EbayListing extends MarketplaceListing {
  platform: "ebay";
  ebay_category_id: string | null;
  store_category_id: string | null;
  store_sku: string | null;
  condition: string;
  condition_notes: string;
  item_specifics: ItemSpecifics;
  fitment: FitmentRow[];
  format: "FIXED_PRICE" | "AUCTION";
  quantity_available: number | null;
  listing_duration: string;
  accept_best_offer: boolean;
  min_best_offer: number | null;
  fulfillment_policy_id: string | null;
  payment_policy_id: string | null;
  return_policy_id: string | null;
  require_immediate_payment: boolean;
  item_location_zip: string | null;
  package: PackageDimensions;
}

export type GoogleCondition = "new" | "refurbished" | "used";

// feed_label/content_language are connection-level, not per-listing.
export interface GoogleListing extends MarketplaceListing {
  platform: "google";
  google_product_category: string | null;
  gtin: string | null;
  mpn: string | null;
  condition: GoogleCondition | null;
  shipping_label: string | null;
}

// Business and catalog are per connection; category uses Google's taxonomy.
export interface MetaListing extends MarketplaceListing {
  platform: "meta";
  meta_product_category: string | null;
  gtin: string | null;
}

// Any-platform Listings row; narrow on `listing.platform` for platform fields.
export type AnyMarketplaceListing = EbayListing | GoogleListing | MetaListing;

// GET /listings?group_by=product row; edit-only fields load via getListing(id).
export interface GroupedListingSummary {
  _id: string;
  platform: MarketplacePlatform;
  state: ListingState;
  sync_status: ListingSyncStatus;
  synced_at: string | null;
  sync_error: string | null;
  external_listing_id: string | null;
  condition: string | null;
  store_sku: string | null;
  updated_at: string;
  ebay_item_url?: string | null;
  external_url?: string | null;
}

export interface ProductListingGroup {
  product: MarketplaceListingProduct | null;
  listings: GroupedListingSummary[];
}

// Editable Google listing fields (lib/marketplace/channelForms.ts).
export interface GoogleListingFormState {
  google_product_category: string;
  gtin: string;
  mpn: string;
  condition: GoogleCondition | "";
  shipping_label: string;
}

export const GOOGLE_LISTING_FORM_INITIAL: GoogleListingFormState = {
  google_product_category: "",
  gtin: "",
  mpn: "",
  condition: "",
  shipping_label: "",
};

// Google panel state: fields plus overrides (Google's API has no photos).
export interface GoogleChannelFormState extends GoogleListingFormState {
  title_override: string;
  description_override: string;
  price_override: string;
}

export const GOOGLE_CHANNEL_FORM_INITIAL: GoogleChannelFormState = {
  ...GOOGLE_LISTING_FORM_INITIAL,
  title_override: "",
  description_override: "",
  price_override: "",
};

// Meta panel state: its two fields plus overrides (no photo overrides).
export interface MetaChannelFormState {
  meta_product_category: string;
  gtin: string;
  title_override: string;
  description_override: string;
  price_override: string;
}

export const META_CHANNEL_FORM_INITIAL: MetaChannelFormState = {
  meta_product_category: "",
  gtin: "",
  title_override: "",
  description_override: "",
  price_override: "",
};

// Product values an empty override inherits (placeholders only, never copied).
export interface ListingProductDefaults {
  title: string;
  price: number | null;
  photos: import("@/types/product").Attachment[];
}

// Form state; numeric fields kept as strings to avoid controlled-input issues.
export interface EbayListingFormState {
  product_id: string;
  variant_id: string;
  title_override: string;
  description_override: string;
  price_override: string;
  photo_overrides: import("@/types/product").Attachment[];
  // No vehicle field: description reads product.vehicle live. eBay-specific:
  ebay_category_id: string;
  store_category_id: string;
  store_sku: string;
  condition: string;
  condition_notes: string;
  item_specifics: {
    brand: string;
    mpn: string;
    superseded_part_number: string[];
    aspects: Record<string, string>;
    authenticity: string;
    warranty: string;
  };
  fitment: FitmentRowFormState[];
  format: "FIXED_PRICE" | "AUCTION";
  quantity_available: string;
  listing_duration: string;
  accept_best_offer: boolean;
  min_best_offer: string;
  fulfillment_policy_id: string;
  payment_policy_id: string;
  return_policy_id: string;
  require_immediate_payment: boolean;
  item_location_zip: string;
  package: PackageFormState;
}

export const EBAY_LISTING_FORM_INITIAL: EbayListingFormState = {
  product_id: "",
  variant_id: "",
  title_override: "",
  description_override: "",
  price_override: "",
  photo_overrides: [],
  ebay_category_id: "",
  store_category_id: "",
  store_sku: "",
  // Empty = use the product's condition (sent as null).
  condition: "",
  condition_notes: "",
  item_specifics: {
    brand: "",
    mpn: "",
    superseded_part_number: [""],
    aspects: {},
    authenticity: "",
    warranty: "",
  },
  fitment: [],
  format: "FIXED_PRICE",
  quantity_available: "",
  listing_duration: "GTC",
  accept_best_offer: false,
  min_best_offer: "",
  fulfillment_policy_id: "",
  payment_policy_id: "",
  return_policy_id: "",
  require_immediate_payment: true,
  item_location_zip: "",
  package: { length: "", width: "", height: "", weight: "" },
};

// Fields shared by a full listing and a grouped summary, for status UI.
export type ListingLike = Pick<AnyMarketplaceListing | GroupedListingSummary, "platform" | "sync_status" | "synced_at" | "external_url">;
