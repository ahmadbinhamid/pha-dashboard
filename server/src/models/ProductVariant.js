// models/ProductVariant.js
// One choice combination of a product, with its own price and SKU.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const combinationSchema = new Schema(
  {
    option: { type: String },
    value: { type: String },
  },
  { _id: false },
);

const productVariantSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
  product: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  combination: [combinationSchema],
  display_name: { type: String, default: null },
  price: { type: Number, default: 0 },
  compare_price: { type: Number, default: null },
  cost_price: { type: Number, default: null },
  sku: { type: String, default: null },
  barcode: { type: String, default: null },
  is_active: { type: Boolean, default: true },
  attachments: [{ type: Schema.Types.ObjectId, ref: "Attachment" }],
  digital_file: {
    type: Schema.Types.ObjectId,
    ref: "Attachment",
    default: null,
  },
});

productVariantSchema.index({ tenant_id: 1, product: 1 });
productVariantSchema.index({ product: 1 });
productVariantSchema.index({ tenant_id: 1, sku: 1 }, { partialFilterExpression: { sku: { $type: "string" } } });

module.exports = model("ProductVariant", productVariantSchema);
