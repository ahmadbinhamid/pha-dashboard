import type { SeoMeta } from "@/types/seo";
import type { FitmentRowFormState } from "./marketplace";
import type { StockStatus } from "./inventory";
import type { ShippingMethod } from "./shipping";

export type ProductType = "physical" | "digital";
export type ProductStatus = "draft" | "active";
export type EbaySyncStatus = "not_listed" | "pending" | "synced" | "error";
export type { StockStatus };

export interface Attachment {
  id: string;
  _id: string;
  uid: string;
  file_name: string;
  original_name: string;
  mime_type: string;
  size: number;
  url: string;
  type: "image" | "video" | "file";
  alt?: string;
  width?: number | null;
  height?: number | null;
  srcset?: string | null;
  variants?: AttachmentVariant[];
}

export interface AttachmentVariant {
  width: number;
  file_name: string;
  url: string;
}

export interface Category {
  _id: string;
  id: string;
  name: string;
  slug: string;
  slug_locked?: boolean;
  seo?: SeoMeta;
  description: string;
  thumbnail: Attachment | null;
  parent: string | null;
  sort_order: number;
}

// /category returns a paginated payload like ProductListData, not Category[].
export interface CategoryListData {
  items: Category[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Location {
  _id: string;
  id: string;
  name: string;
  address?: string;
  is_active: boolean;
}

export interface Choice {
  name: string;
  items: string[];
}

// Staff-only note thread, never shown to customers; mirrors OrderInternalNote.
export interface ProductInternalNote {
  _id: string;
  text: string;
  author: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface ProductVariant {
  _id: string;
  id: string;
  product: string;
  combination: Array<{ option: string; value: string }>;
  display_name: string;
  price: number;
  compare_price: number | null;
  cost_price: number | null;
  sku: string | null;
  barcode: string | null;
  is_active: boolean;
  attachments: Attachment[];
  digital_file: Attachment | null;
  ebay_listing_id: string | null;
  ebay_sync_status: EbaySyncStatus;
}

export type ProductCondition = "NEW" | "USED";
export type ProductAuthenticity = "Genuine" | "Aftermarket";

// Product-list vehicle filter; each list is "any of", an empty list is any.
export interface ProductVehicleSearch {
  makes: string[];
  models: string[];
  modelCodes: string[];
  years: string[];
}

export interface ProductVehicle {
  make: string | null;
  model: string | null;
  model_code: string | null;
  year_from: number | null;
  year_to: number | null;
}

// Packed size in cm, weight in kg; null = not set.
export interface PackageDimensions {
  length: number | null;
  width: number | null;
  height: number | null;
  weight: number | null;
}

// Same fields as typed into a form; "" = not set.
export interface PackageFormState {
  length: string;
  width: string;
  height: string;
  weight: string;
}

export interface Product {
  _id: string;
  id: string;
  title: string;
  slug: string;
  slug_locked?: boolean;
  seo?: SeoMeta;
  description: string;
  type: ProductType;
  status: ProductStatus;
  is_published_online: boolean;
  price: number;
  compare_price: number | null;
  cost_price: number | null;
  shipping_cost: number | null;
  // Absent on documents saved before shipping methods existed = standard.
  shipping_method?: ShippingMethod;
  // Transdirect only; absent on older documents = no tailgate.
  tailgate_pickup?: boolean;
  tailgate_delivery?: boolean;
  is_taxable: boolean;
  sku: string | null;
  barcode: string | null;
  stock_control: boolean;
  has_variants: boolean;
  brand: string | null;
  mpn: string | null;
  condition: ProductCondition;
  authenticity: ProductAuthenticity | null;
  // Default fitment; additional_fitments lists the other compatible vehicles.
  vehicle: ProductVehicle;
  additional_fitments?: ProductVehicle[];
  // Absent on documents saved before products had one.
  package?: PackageDimensions;
  // Shelf/bin location, e.g. "A3-02"; printed on the product tag.
  bay?: string | null;
  attachments: Attachment[];
  categories: Category[];
  tags: string[];
  related_products: Product[];
  choices: Choice[];
  digital_file: Attachment | null;
  stock_count: number | null;
  stock_status: StockStatus;
  internal_notes: ProductInternalNote[];
  created_at: string;
  updated_at: string;
}

export interface StockEntry {
  // null = the server's default, Main Warehouse (no locations.view needed).
  location_id: string | null;
  location_name: string;
  qty: number;
}

export interface ProductCreateFormState {
  title: string;
  description: string;
  price: string;
  compare_price: string;
  cost_price: string;
  shipping_cost: string;
  is_taxable: boolean;
  barcode: string;
  stock_control: boolean;
  stock_entries: StockEntry[];
  brand: string;
  mpn: string;
  condition: ProductCondition;
  authenticity: ProductAuthenticity | "";
  fitments: FitmentRowFormState[];
  type: ProductType;
  status: ProductStatus;
  is_published_online: boolean;
  categories: string[];
  tags: string[];
  images: Attachment[];
  // Posted as real notes after create; addProductNote needs a productId.
  notes: string[];
}

export interface ProductEditFormState {
  title: string;
  description: string;
  price: string;
  compare_price: string;
  cost_price: string;
  shipping_cost: string;
  is_taxable: boolean;
  sku: string;
  barcode: string;
  brand: string;
  mpn: string;
  condition: ProductCondition;
  authenticity: ProductAuthenticity | "";
  fitments: FitmentRowFormState[];
  type: ProductType;
  status: ProductStatus;
  is_published_online: boolean;
  stock_control: boolean;
  has_variants: boolean;
  categories: string[];
  tags: string[];
  images: Attachment[];
  choices: Choice[];
}

export type { EbaySettings, EbayStatus } from "./ebaySettings";

export interface ProductListData {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProductStats {
  totalSkus: number;
  totalStockUnits: number;
  outOfStockCount: number;
  avgPrice: number;
  avgMarginPct: number | null;
}