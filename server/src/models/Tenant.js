// models/Tenant.js

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { toUploadRef } = require("../utils/uploadUrl");
const {
  TENANT_STATUS,
  CONNECTION_STATUS,
  PAYMENT_DOMAIN_MODE,
  TENANT_DEFAULT_BRAND_MAX,
} = require("../constants/tenant.constants");

const bankDetailsSchema = new Schema(
  {
    bank_name: { type: String, default: null },
    account_name: { type: String, default: null },
    bsb: { type: String, default: null },
    account_number: { type: String, default: null },
  },
  { _id: false },
);

const pickupLocationSchema = new Schema(
  {
    name: { type: String, default: null },
    address: { type: String, default: null },
    country: { type: String, default: null },
    trading_hours: { type: [String], default: [] },
  },
  { _id: false },
);

const tenantSchema = buildSchema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  // SKU prefix only; order/invoice prefixes differ so a SKU never looks like one.
  code: { type: String, required: true, trim: true, uppercase: true, unique: true },
  status: {
    type: String,
    enum: Object.values(TENANT_STATUS),
    default: TENANT_STATUS.ACTIVE,
  },
  // Set by the platform console; cleared again on reactivate/restore.
  status_reason: { type: String, default: null },
  status_changed_at: { type: Date, default: null },
  status_changed_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  // Archived tenants are purged by the platform worker once this passes.
  delete_after: { type: Date, default: null },

  // Enabled registry keys; null (every tenant before modules) means all active.
  modules: { type: [String], default: null },
  integrations: { type: [String], default: null },

  // Dealer profile captured at onboarding and edited from the console.
  primary_contact_name: { type: String, default: null, trim: true },
  business_address: { type: String, default: null, trim: true },
  employee_count: { type: Number, default: null, min: 0 },
  business_notes: { type: String, default: null },
  // Unique: one application can never produce two dealers.
  onboarding_application_id: { type: Schema.Types.ObjectId, ref: "OnboardingApplication", default: null },

  // Snapshotted per order at creation, so a change never relabels past orders.
  order_number_prefix: { type: String, default: "ORD", trim: true, uppercase: true, maxlength: 10 },
  invoice_number_prefix: { type: String, default: "INV", trim: true, uppercase: true, maxlength: 10 },

  // Company profile shown on invoices, emails and the storefront.
  company_name: { type: String, default: null },
  abn: { type: String, default: null },
  phone: { type: String, default: null },
  email: { type: String, default: null },
  bank_details: { type: bankDetailsSchema, default: () => ({}) },
  pickup_location: { type: pickupLocationSchema, default: () => ({}) },
  warranty_text: { type: String, default: null },
  // Opt-in brand for brandless products on Meta/Google; null = never invent one.
  default_brand: { type: String, default: null, trim: true, maxlength: TENANT_DEFAULT_BRAND_MAX },
  legal_disclaimer_text: { type: String, default: null },

  // Payment link host; VENDOR_SLUG needs `slug` to be a valid public DNS label.
  payment_domain_mode: {
    type: String,
    enum: Object.values(PAYMENT_DOMAIN_MODE),
    default: PAYMENT_DOMAIN_MODE.DEFAULT,
  },

  // Upload file names only; toUploadUrl adds UPLOADS_URL's host on read.
  logo_url: { type: String, default: null, set: toUploadRef },
  favicon_url: { type: String, default: null, set: toUploadRef },
  brand_colour: { type: String, default: "#000000" },
  accent_colour: { type: String, default: "#FFFFFF" },

  // Stripe BYOK: secret_key/webhook_secret are encrypted at rest (AES-256-GCM).
  stripe_secret_key_ciphertext: { type: String, default: null, select: false },
  stripe_secret_key_iv: { type: String, default: null, select: false },
  stripe_secret_key_tag: { type: String, default: null, select: false },
  // Not secret — safe to read directly, used to init Stripe.js client-side.
  stripe_publishable_key: { type: String, default: null },

  // NOTE: opaque callback id; partial index, as sparse would collide on nulls.
  stripe_webhook_token: { type: String, default: null },
  stripe_webhook_secret_ciphertext: { type: String, default: null, select: false },
  stripe_webhook_secret_iv: { type: String, default: null, select: false },
  stripe_webhook_secret_tag: { type: String, default: null, select: false },

  stripe_connection_status: {
    type: String,
    enum: Object.values(CONNECTION_STATUS),
    default: CONNECTION_STATUS.NOT_CONNECTED,
  },
  stripe_connected_at: { type: Date, default: null },
  stripe_last_error: { type: String, default: null },

  // Tenant SMTP for order emails; unset falls back, system mail never uses it.
  smtp_host: { type: String, default: null },
  smtp_port: { type: Number, default: null },
  smtp_user: { type: String, default: null },
  smtp_pass_ciphertext: { type: String, default: null, select: false },
  smtp_pass_iv: { type: String, default: null, select: false },
  smtp_pass_tag: { type: String, default: null, select: false },
  // Optional overrides for the "From" header; default to company_name/smtp_user.
  smtp_from_name: { type: String, default: null },
  smtp_from_email: { type: String, default: null },

  smtp_connection_status: {
    type: String,
    enum: Object.values(CONNECTION_STATUS),
    default: CONNECTION_STATUS.NOT_CONNECTED,
  },
  smtp_connected_at: { type: Date, default: null },
  smtp_last_error: { type: String, default: null },
});

tenantSchema.index({ status: 1, delete_after: 1 });
tenantSchema.index({ created_at: -1 });
tenantSchema.index(
  { onboarding_application_id: 1 },
  { unique: true, partialFilterExpression: { onboarding_application_id: { $type: "objectId" } } },
);

tenantSchema.index(
  { stripe_webhook_token: 1 },
  { unique: true, partialFilterExpression: { stripe_webhook_token: { $type: "string" } } },
);

module.exports = model("Tenant", tenantSchema);
