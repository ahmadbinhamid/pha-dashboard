// models/OneTimeDiscount.js
// A staff-issued, single-use code with its own percent off and minimum spend.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { ONE_TIME_DISCOUNT_STATUS, ONE_TIME_DISCOUNT_EVENT } = require("../constants/discount.constants");

const eventSchema = new Schema(
  {
    type: { type: String, enum: Object.values(ONE_TIME_DISCOUNT_EVENT), required: true },
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: "User", default: null },
    order_id: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    email: { type: String, default: null },
    note: { type: String, default: null },
  },
  { _id: false },
);

const oneTimeDiscountSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    percent_off: { type: Number, required: true },
    minimum_order_cents: { type: Number, required: true, min: 0 },
    customer_email: { type: String, default: null, trim: true, lowercase: true },
    created_by: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: Object.values(ONE_TIME_DISCOUNT_STATUS), default: ONE_TIME_DISCOUNT_STATUS.AVAILABLE },
    // Held by one unpaid order; redeemed only when an order is paid.
    reserved_order_id: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    reserved_email: { type: String, default: null },
    reserved_at: { type: Date, default: null },
    redeemed_order_id: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    redeemed_at: { type: Date, default: null },
    disabled_at: { type: Date, default: null },
    disabled_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
    last_emailed_at: { type: Date, default: null },
    events: { type: [eventSchema], default: [] },
  },
  { softDelete: false },
);

// Unique across every store, so a code can never resolve in the wrong one.
oneTimeDiscountSchema.index({ code: 1 }, { unique: true });
oneTimeDiscountSchema.index({ tenant_id: 1, status: 1, created_at: -1 });
oneTimeDiscountSchema.index({ tenant_id: 1, created_at: -1 });

module.exports = model("OneTimeDiscount", oneTimeDiscountSchema);
