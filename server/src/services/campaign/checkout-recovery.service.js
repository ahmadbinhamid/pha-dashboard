// services/campaign/checkout-recovery.service.js
// Saved checkouts for the abandoned-cart email, and the restore link.

const AbandonedCheckout = require("../../models/AbandonedCheckout");
const { getProductSuggestions } = require("../product.service");
const { ensureCheckoutContact } = require("./contact.service");
const { httpError } = require("../../utils/http/httpError");
const { CHECKOUT_RECOVERY } = require("../../constants/automation.constants");

/** Same product twice in one cart becomes one line. */
function mergeLines(items) {
  const byId = new Map();
  for (const { product, quantity } of items) {
    const key = String(product);
    byId.set(key, Math.min((byId.get(key) ?? 0) + quantity, CHECKOUT_RECOVERY.MAX_QUANTITY));
  }
  return [...byId].slice(0, CHECKOUT_RECOVERY.MAX_ITEMS).map(([product, quantity]) => ({ product, quantity }));
}

/** Without consent nothing is kept, and an earlier save is dropped. */
async function captureCheckout(tenantId, { email, first_name, items, marketing_opt_in }) {
  if (!marketing_opt_in) {
    await AbandonedCheckout.deleteOne({ tenant_id: tenantId, email });
    return { saved: false };
  }
  const lines = mergeLines(items);
  // Ids come from the browser, so keep only this store's products.
  const found = await getProductSuggestions(lines.map((l) => l.product), tenantId);
  const known = new Set(found.map((p) => String(p._id)));
  const kept = lines.filter((l) => known.has(String(l.product)));
  if (!kept.length) return { saved: false };
  await AbandonedCheckout.updateOne(
    { tenant_id: tenantId, email },
    { $set: { items: kept, first_name: first_name || null, activity_at: new Date() } },
    { upsert: true, setDefaultsOnInsert: true },
  );
  await ensureCheckoutContact(tenantId, { email, first_name });
  return { saved: true };
}

/** Product ids and quantities behind a restore link. */
async function getRecoveryCart(tenantId, token) {
  const checkout = await AbandonedCheckout.findOne({ tenant_id: tenantId, token }).select("items").lean();
  if (!checkout) throw httpError("This cart link has expired", 404);
  return { items: checkout.items.map((i) => ({ product: String(i.product), quantity: i.quantity })) };
}

function cursorDueCheckouts(tenantId, { since, before }) {
  return AbandonedCheckout.find({ tenant_id: tenantId, activity_at: { $gte: since, $lte: before } })
    .select("_id email activity_at")
    .lean()
    .cursor();
}

async function findCheckout(id) {
  return AbandonedCheckout.findById(id).lean();
}

/** Lines as the products email block draws them, in cart order. */
async function cartProductItems(checkout) {
  const products = await getProductSuggestions(checkout.items.map((i) => String(i.product)), checkout.tenant_id);
  const qty = new Map(checkout.items.map((i) => [String(i.product), i.quantity]));
  return products.map((p) => {
    const quantity = qty.get(String(p._id)) ?? 1;
    return {
      title: quantity > 1 ? `${p.title} × ${quantity}` : p.title,
      image: p.attachments?.[0]?.url ?? "",
      url: p.slug ? `/product/${p.slug}` : "/cart",
      price_label: Number.isFinite(p.price) ? `$${p.price.toFixed(2)}` : "",
    };
  });
}

module.exports = { captureCheckout, getRecoveryCart, cursorDueCheckouts, findCheckout, cartProductItems };
