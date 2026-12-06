// services/order-search.service.js
// Order free-text search, shared by the order and payment lists.

const Order = require("../models/Order");
const Tenant = require("../models/Tenant");
const { buildWordSearchOr } = require("../utils/regex");
const { stripOrderNumberPrefix } = require("../utils/orderNumberFormat");

const ORDER_SEARCH_FIELDS = ["order_number", "invoice_number", "customer.name", "customer.email"];

/** $or conditions matching order/invoice number, customer name or email. */
async function buildOrderSearchOr(search, tenantId) {
  const tenant = await Tenant.findById(tenantId).select("order_number_prefix invoice_number_prefix").lean();
  const stripped = stripOrderNumberPrefix(search, [tenant?.order_number_prefix, tenant?.invoice_number_prefix]);
  return buildWordSearchOr(ORDER_SEARCH_FIELDS, stripped);
}

/** Ids of the tenant's orders matching the search, for filtering by order. */
async function findOrderIdsMatchingSearch(search, tenantId) {
  const $or = await buildOrderSearchOr(search, tenantId);
  if (!$or.length) return [];
  return Order.distinct("_id", { tenant_id: tenantId, $or });
}

module.exports = { buildOrderSearchOr, findOrderIdsMatchingSearch };
