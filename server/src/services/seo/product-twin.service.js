// services/seo/product-twin.service.js
// Live products sharing one title: search engines index one as the main copy.

const Product = require("../../models/Product");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { getTotalStockForProducts } = require("../inventory.service");

const liveWithTitles = (tenantId, titles) => ({
  tenant_id: tenantId,
  is_published_online: true,
  status: PRODUCT_STATUS.ACTIVE,
  title: { $in: titles },
});

// A wrecker's twins sell one by one, so a stocked copy leads, then the oldest.
function pickLead(twins, stock) {
  const inStock = twins.find((t) => !t.stock_control || (stock.get(String(t._id)) ?? 0) > 0);
  return (inStock ?? twins[0]).slug;
}

/** Title to the slug of its main copy, for titles shared by 2+ products. */
async function leadSlugsByTitle(tenantId, titles) {
  const unique = [...new Set(titles.filter(Boolean))];
  if (!unique.length) return new Map();
  const rows = await Product.find(liveWithTitles(tenantId, unique))
    .select("slug title stock_control")
    .sort({ _id: 1 })
    .lean();

  const groups = new Map();
  for (const row of rows) groups.set(row.title, [...(groups.get(row.title) ?? []), row]);
  const shared = [...groups.values()].filter((twins) => twins.length > 1);
  if (!shared.length) return new Map();

  const counted = shared.flat().filter((t) => t.stock_control).map((t) => t._id);
  const stock = await getTotalStockForProducts(counted);
  return new Map(shared.map((twins) => [twins[0].title, pickLead(twins, stock)]));
}

/** The main copy's slug when `product` is a twin of it, else null. */
async function canonicalTwinSlug(tenantId, product) {
  const lead = (await leadSlugsByTitle(tenantId, [product.title])).get(product.title);
  return lead && lead !== product.slug ? lead : null;
}

module.exports = { leadSlugsByTitle, canonicalTwinSlug };
