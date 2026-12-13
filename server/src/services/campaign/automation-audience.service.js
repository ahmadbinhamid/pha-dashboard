// services/campaign/automation-audience.service.js
// Order lookups behind automations: lapsed buyers and recovered carts.

const Order = require("../../models/Order");
const { toObjectId } = require("../../utils/objectId");
const { PURCHASED_ORDER_STATUSES, WIN_BACK_CHANNELS } = require("../../constants/automation.constants");

/** Buyers whose latest purchase falls inside [since, before], streamed. */
function cursorLapsedCustomers(tenantId, { since, before }) {
  return Order.aggregate([
    {
      $match: {
        tenant_id: toObjectId(tenantId),
        created_at: { $gte: since },
        status: { $in: PURCHASED_ORDER_STATUSES },
        channel: { $in: WIN_BACK_CHANNELS },
        "customer.email": { $type: "string", $ne: "" },
      },
    },
    { $sort: { created_at: -1 } },
    { $group: { _id: "$customer.email", last_order_id: { $first: "$_id" }, last_at: { $first: "$created_at" } } },
    // Anyone who bought again since then is still active.
    { $match: { last_at: { $lte: before } } },
  ])
    .allowDiskUse(true)
    .cursor({ batchSize: 200 });
}

/** Whether `email` paid for an order after `since`. */
async function hasPurchasedSince(tenantId, email, since) {
  const hit = await Order.exists({
    tenant_id: tenantId,
    "customer.email": email,
    created_at: { $gt: since },
    status: { $in: PURCHASED_ORDER_STATUSES },
  });
  return Boolean(hit);
}

module.exports = { cursorLapsedCustomers, hasPurchasedSince };
