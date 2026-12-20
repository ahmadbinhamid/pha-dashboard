export type DiscountType = "percent" | "fixed" | "free_shipping";
export type DiscountScope = "storewide" | "categories";
export type DiscountStatus = "live" | "scheduled" | "paused" | "ended" | "exhausted";
// Form shortcut for min/max_order_number, "custom" edits them directly.
export type OrderRule = "any" | "first" | "second" | "repeat" | "custom";
// List filter: "inactive" groups paused, ended and used-up discounts.
export type DiscountListFilter = "all" | "live" | "scheduled" | "inactive";

export interface Discount {
  _id: string;
  name: string;
  // Null for automatic discounts.
  code: string | null;
  is_automatic: boolean;
  // Signup-offer discounts hand each email its own code instead.
  unique_codes?: boolean;
  code_prefix?: string | null;
  code_valid_days?: number | null;
  discount_type: DiscountType;
  // Percent or dollars by discount_type, 0 for free shipping.
  discount_value: number;
  // Dollars, 0 means no minimum.
  minimum_order: number;
  scope: DiscountScope;
  category_ids: string[];
  starts_at: string | null;
  ends_at: string | null;
  // Null is unlimited.
  usage_limit: number | null;
  usage_count: number;
  once_per_customer: boolean;
  // Which of the shopper's paid website orders qualify (1 = first), null is open.
  min_order_number: number | null;
  max_order_number: number | null;
  active: boolean;
  status: DiscountStatus;
  created_at: string;
  updated_at: string;
}

export interface DiscountRedemption {
  _id: string;
  customer_email: string;
  discount_amount: number; // cents
  order_total: number; // cents
  created_at: string;
  // Null if the order was deleted.
  order: {
    _id: string;
    order_number: string;
    order_number_prefix: string;
    status: string;
    total: number;
  } | null;
}

export interface DiscountUsage {
  orders_count: number;
  discount_total: number; // cents
  order_total: number; // cents
  recent: DiscountRedemption[];
}

export interface DiscountDetail extends Discount {
  usage: DiscountUsage;
}

// Targeting already expanded to sub-categories, as the storefront needs it.
export interface FeaturedDiscount extends Discount {
  eligible_category_ids: string[];
}

export type DiscountPayload = Partial<
  Pick<
    Discount,
    | "name"
    | "code"
    | "is_automatic"
    | "discount_type"
    | "discount_value"
    | "minimum_order"
    | "scope"
    | "category_ids"
    | "starts_at"
    | "ends_at"
    | "usage_limit"
    | "once_per_customer"
    | "min_order_number"
    | "max_order_number"
    | "active"
  >
>;

export type OneTimeDiscountStatus = "available" | "redeemed" | "disabled";
export type OneTimeDiscountEventType =
  | "generated"
  | "emailed"
  | "reserved"
  | "released"
  | "redeemed"
  | "disabled"
  | "duplicate_use";

export interface OneTimeDiscountUser {
  _id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface OneTimeDiscountOrderRef {
  _id: string;
  number: string;
}

export interface OneTimeDiscount {
  _id: string;
  code: string;
  discount_type: OneTimeDiscountType;
  // Set for percent codes, else null.
  percent_off: number | null;
  // Dollars, set for fixed codes, else null.
  amount_off: number | null;
  // Dollars; 0 is no minimum.
  minimum_spend: number;
  customer_email: string | null;
  created_by: OneTimeDiscountUser | null;
  status: OneTimeDiscountStatus;
  // Set while an unpaid checkout holds the code.
  reserved_order_id: string | null;
  redeemed_order: OneTimeDiscountOrderRef | null;
  redeemed_at: string | null;
  disabled_at: string | null;
  last_emailed_at: string | null;
  created_at: string;
}

export interface OneTimeDiscountEvent {
  type: OneTimeDiscountEventType;
  at: string;
  by: OneTimeDiscountUser | null;
  order_id: string | null;
  email: string | null;
  note: string | null;
}

export interface OneTimeDiscountDetail extends OneTimeDiscount {
  disabled_by: OneTimeDiscountUser | null;
  // Newest first.
  events: OneTimeDiscountEvent[];
}

export type OneTimeDiscountType = Exclude<DiscountType, "free_shipping">;

export type OneTimeDiscountStatusFilter = OneTimeDiscountStatus | "all";

export interface OneTimeDiscountListParams {
  page: number;
  limit: number;
  status?: OneTimeDiscountStatus;
  search?: string;
}

export interface GenerateOneTimeDiscountPayload {
  discount_type: OneTimeDiscountType;
  percent_off?: number;
  amount_off?: number;
  minimum_spend?: number;
  customer_email?: string;
}
