// services/ebay/ebay.account-deletion.service.js
// eBay Marketplace Account Deletion: scrub a deleted buyer's personal data.

const Order = require("../../models/Order");
const { ORDER_CHANNEL } = require("../../constants/order.constants");

const REMOVED = "Removed";
const DELETION_TOPIC = "MARKETPLACE_ACCOUNT_DELETION";

// Totals, items and state stay for the books; anything naming the buyer goes.
const ERASED_BUYER_FIELDS = {
  "customer.name": "Deleted eBay user",
  "customer.company_name": null,
  "customer.email": null,
  "customer.phone": null,
  external_buyer_username: null,
  external_raw_payload: null,
};

const ERASED_ADDRESS_FIELDS = {
  "shipping_address.address": REMOVED,
  "shipping_address.suburb": REMOVED,
  "shipping_address.postcode": "0000",
};

/** Anonymises every tenant's eBay orders from this buyer; returns the count. */
async function eraseEbayBuyer(username) {
  if (!username) return 0;
  const filter = { channel: ORDER_CHANNEL.EBAY, external_buyer_username: username };
  // Address first, as step two clears the username; $set into null fails.
  await Order.updateMany({ ...filter, shipping_address: { $type: "object" } }, { $set: ERASED_ADDRESS_FIELDS });
  const { modifiedCount } = await Order.updateMany(filter, { $set: ERASED_BUYER_FIELDS });
  return modifiedCount;
}

/** Erases the buyer a verified deletion notice names; other topics no-op. */
function handleDeletionNotification(payload) {
  if (payload?.metadata?.topic !== DELETION_TOPIC) return Promise.resolve(0);
  return eraseEbayBuyer(payload?.notification?.data?.username);
}

module.exports = { eraseEbayBuyer, handleDeletionNotification };
