// services/campaign/segment.service.js
// Resolves a customer segment to buyer emails, streamed in chunks.

const { toObjectId } = require("../../utils/objectId");
const { cursorBuyerEmails } = require("../order.service");
const { cursorCustomerEmails } = require("../customer.service");
const { CUSTOMER_TYPE, SEGMENT_CHUNK_SIZE } = require("../../constants/campaign.constants");

const DAY_MS = 24 * 60 * 60 * 1000;

/** Trade-account filter, shared by the customer and order queries. */
function businessMatch(segment) {
  if (segment.business_ids?.length) return { business_id: { $in: segment.business_ids.map(toObjectId) } };
  if (segment.customer_type === CUSTOMER_TYPE.RETAIL) return { business_id: null };
  if (segment.customer_type === CUSTOMER_TYPE.WHOLESALE) return { business_id: { $ne: null } };
  return {};
}

const hasPurchaseCriteria = (s) =>
  Boolean(s.category_ids?.length || s.purchased_within_days || s.min_orders || s.min_spend);

/** Purchase history filters go to orders; otherwise customer records. */
function sourceCursor(tenantId, segment) {
  const match = businessMatch(segment);
  if (!hasPurchaseCriteria(segment)) return cursorCustomerEmails(tenantId, match);
  if (segment.purchased_within_days) {
    match.created_at = { $gte: new Date(Date.now() - segment.purchased_within_days * DAY_MS) };
  }
  return cursorBuyerEmails(tenantId, {
    match,
    categoryIds: segment.category_ids ?? [],
    minOrders: segment.min_orders || 0,
    minSpendCents: Math.round((segment.min_spend || 0) * 100),
  });
}

// Aggregates yield { _id: email }, customer finds yield { email }.
const emailOf = (row) => String(row.email ?? row._id ?? "").trim().toLowerCase();

/** Distinct emails in the segment, yielded in chunks for $in lookups. */
async function* cursorSegmentEmails(tenantId, segment = {}) {
  const seen = new Set();
  let chunk = [];
  for await (const row of sourceCursor(tenantId, segment)) {
    const email = emailOf(row);
    if (!email || seen.has(email)) continue;
    seen.add(email);
    chunk.push(email);
    if (chunk.length >= SEGMENT_CHUNK_SIZE) {
      yield chunk;
      chunk = [];
    }
  }
  if (chunk.length) yield chunk;
}

module.exports = { cursorSegmentEmails };
