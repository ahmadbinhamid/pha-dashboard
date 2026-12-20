// models/OneTimeDiscount.js
// A staff-issued, single-use code for an amount or percent off.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { DISCOUNT_TYPE, ONE_TIME_DISCOUNT_STATUS, ONE_TIME_DISCOUNT_EVENT } = require("../constants/discount.constants");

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
    discount_type: { type: String, enum: [DISCOUNT_TYPE.PERCENT, DISCOUNT_TYPE.FIXED], default: DISCOUNT_TYPE.PERCENT },
    // One of these is set, matching discount_type.
    percent_off: { type: Number, default: null },
    amount_off_cents: { type: Number, default: null },
    // 0 is no minimum.
    minimum_order_cents: { type: Number, default: 0, min: 0 },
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
