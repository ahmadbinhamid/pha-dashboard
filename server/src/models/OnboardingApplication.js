// models/OnboardingApplication.js
// A prospective dealer, from invite to submitted form to created tenant.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { ONBOARDING_STATUS } = require("../constants/onboarding.constants");

const businessSchema = new Schema(
  {
    business_name: { type: String, default: null, trim: true },
    contact_name: { type: String, default: null, trim: true },
    email: { type: String, default: null, trim: true, lowercase: true },
    phone: { type: String, default: null, trim: true },
    address: { type: String, default: null, trim: true },
    employee_count: { type: Number, default: null, min: 0 },
    notes: { type: String, default: null },
  },
  { _id: false },
);

const historySchema = new Schema(
  {
    status: { type: String, enum: Object.values(ONBOARDING_STATUS), required: true },
    at: { type: Date, required: true },
    // null when the client moved it (opened or submitted the form).
    by: { type: Schema.Types.ObjectId, ref: "User", default: null },
    note: { type: String, default: null },
  },
  { _id: false },
);

const provisionedUserSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    email: { type: String, required: true },
    role_name: { type: String, default: null },
  },
  { _id: false },
);

const onboardingApplicationSchema = buildSchema(
  {
    contact_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    status: { type: String, enum: Object.values(ONBOARDING_STATUS), default: ONBOARDING_STATUS.INVITATION_SENT },
    status_history: { type: [historySchema], default: [] },

    // Only the SHA-256 of the emailed token is kept.
    token_hash: { type: String, default: null, select: false },
    expires_at: { type: Date, default: null },
    sent_at: { type: Date, default: null },
    sent_count: { type: Number, default: 0 },
    invited_by: { type: Schema.Types.ObjectId, ref: "User", default: null },

    business: { type: businessSchema, default: () => ({}) },
    // What the client asked for; recorded only, never applied by itself.
    requested_modules: { type: [String], default: [] },
    requested_integrations: { type: [String], default: [] },
    first_opened_at: { type: Date, default: null },
    submitted_at: { type: Date, default: null },

    // What a super admin approved; null until reviewed.
    approved_modules: { type: [String], default: null },
    approved_integrations: { type: [String], default: null },
    reviewed_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewed_at: { type: Date, default: null },
    rejection_reason: { type: String, default: null },
    admin_notes: { type: String, default: null },

    // Create Dealer's lock; a set tenant_id means it already ran.
    creating_at: { type: Date, default: null },
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", default: null },
    dealer_created_at: { type: Date, default: null },
    dealer_created_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
    provisioned_users: { type: [provisionedUserSchema], default: [] },
  },
  { softDelete: false },
);

onboardingApplicationSchema.index({ token_hash: 1 });
onboardingApplicationSchema.index({ status: 1, updated_at: -1 });
onboardingApplicationSchema.index({ created_at: -1 });
onboardingApplicationSchema.index({ email: 1 });

module.exports = model("OnboardingApplication", onboardingApplicationSchema);
