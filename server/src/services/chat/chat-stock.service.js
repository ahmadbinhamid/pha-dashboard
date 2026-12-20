// services/chat/chat-stock.service.js
// Finds a tenant's stock for staff to share in chat as public listing links.

const mongoose = require("mongoose");
const productService = require("../product.service");
const { getSeoSettings } = require("../seo/seo-settings.service");
const { buildProductFilter } = require("../../utils/productFilter");
const { storefrontProductUrl } = require("../../utils/storefrontUrl");
const { httpError } = require("../../utils/http/httpError");
const { PRODUCT_STATUS, STOCK_STATUS } = require("../../constants/product.constants");
const { UPLOAD_KIND } = require("../../constants/upload.constants");
const { CHAT_LIMITS, STOCK_SHARE_BLOCK, STOCK_SHARE_BLOCK_MESSAGE } = require("../../constants/chat.constants");

// A product with no fitment stores `vehicle: null`, which defaults don't catch.
function yearRange(vehicle) {
  const { year_from: from, year_to: to } = vehicle ?? {};
  return from && to && from !== to ? `${from}–${to}` : from || to ? String(from || to) : null;
}

/** Why a product can't be shared as available, or null when it can. */
function shareBlock(product) {
  if (product.status !== PRODUCT_STATUS.ACTIVE) return STOCK_SHARE_BLOCK.DRAFT;
  if (!product.is_published_online) return STOCK_SHARE_BLOCK.UNPUBLISHED;
  if (product.stock_status === STOCK_STATUS.OUT_OF_STOCK) return STOCK_SHARE_BLOCK.OUT_OF_STOCK;
  return null;
}

const vehicleLabel = (vehicle) => [yearRange(vehicle), vehicle?.make, vehicle?.model].filter(Boolean).join(" ") || null;

const firstImage = (product) => product.attachments?.find((a) => a.type === UPLOAD_KIND.IMAGE)?.url ?? product.attachments?.[0]?.url ?? null;

/** One search result as the picker shows it. */
function toStockResult(product) {
  const block = shareBlock(product);
  return {
    _id: product._id,
    sku: product.sku ?? null,
    title: product.title,
    make: product.vehicle?.make ?? null,
    model: product.vehicle?.model ?? null,
    year: yearRange(product.vehicle),
    image_url: firstImage(product),
    stock_status: product.stock_status,
    stock_count: product.stock_count ?? null,
    shareable: !block,
    share_block: block,
    share_block_message: block ? STOCK_SHARE_BLOCK_MESSAGE[block] : null,
  };
}

/** Stock-number first: an exact SKU match ranks above word matches. */
async function searchStock(tenantId, search) {
  const term = String(search ?? "").trim().slice(0, CHAT_LIMITS.SEARCH_MAX);
  if (!term) return [];
  const filter = buildProductFilter({ search: term }, { authenticated: true, tenantId });
  const { items } = await productService.getProducts(filter, { skip: 0, limit: CHAT_LIMITS.STOCK_SEARCH_LIMIT });
  const exact = term.toUpperCase();
  return items
    .sort((a, b) => Number(b.sku?.toUpperCase() === exact) - Number(a.sku?.toUpperCase() === exact))
    .map(toStockResult);
}

/** Links for a staff message; refuses anything not live and in stock. */
async function resolveStockLinks(tenantId, productIds) {
  const ids = [...new Set((productIds ?? []).map(String))];
  if (!ids.length) return [];
  if (ids.length > CHAT_LIMITS.LINKS_MAX) throw httpError(`Share up to ${CHAT_LIMITS.LINKS_MAX} stock items at once`, 400);
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw httpError("Stock not found", 404);

  const [{ items }, { storefront_url: origin }] = await Promise.all([
    productService.getProductsByIds(ids, { match: { tenant_id: new mongoose.Types.ObjectId(String(tenantId)) } }),
    getSeoSettings(tenantId),
  ]);
  if (items.length !== ids.length) throw httpError("Some of that stock no longer exists", 404);

  const blocked = items.map((p) => ({ p, block: shareBlock(p) })).find((x) => x.block);
  if (blocked) {
    const label = blocked.p.sku ?? blocked.p.title;
    throw httpError(`${label}: ${STOCK_SHARE_BLOCK_MESSAGE[blocked.block]}`, 422);
  }
  return items.map((p) => ({
    product_id: p._id,
    title: p.title,
    subtitle: [p.sku, vehicleLabel(p.vehicle)].filter(Boolean).join(" · ") || null,
    url: storefrontProductUrl(origin, p.slug),
    image_url: firstImage(p),
  }));
}

module.exports = { searchStock, resolveStockLinks };
