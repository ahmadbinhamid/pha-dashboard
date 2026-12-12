// services/order-search.service.js
// Order free-text search, shared by the order and payment lists.

const Order = require("../models/Order");
const Tenant = require("../models/Tenant");
const { buildAllWordsSearchAnd } = require("../utils/regex");
const { stripOrderNumberPrefix } = require("../utils/orderNumberFormat");

// Order/invoice number plus every customer detail the Orders list shows.
const ORDER_SEARCH_FIELDS = [
  "order_number",
  "invoice_number",
  "customer.name",
  "customer.email",
  "customer.company_name",
];

/** Every word must match some field, as the customers search does; or null. */
async function buildOrderSearchFilter(search, tenantId) {
  const tenant = await Tenant.findById(tenantId).select("order_number_prefix invoice_number_prefix").lean();
  const stripped = stripOrderNumberPrefix(search, [tenant?.order_number_prefix, tenant?.invoice_number_prefix]);
  const $and = buildAllWordsSearchAnd(ORDER_SEARCH_FIELDS, stripped);
  return $and.length ? { $and } : null;
}

/** Ids of the tenant's orders matching the search, for filtering by order. */
async function findOrderIdsMatchingSearch(search, tenantId) {
  const match = await buildOrderSearchFilter(search, tenantId);
  if (!match) return [];
  return Order.distinct("_id", { tenant_id: tenantId, ...match });
}

module.exports = { buildOrderSearchFilter, findOrderIdsMatchingSearch };
