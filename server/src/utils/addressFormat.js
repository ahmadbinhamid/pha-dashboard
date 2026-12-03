// utils/addressFormat.js

// Strips eBay's "ebay:<code>, " prefix; no-op otherwise, safe everywhere.
function stripEbayAddressPrefix(address) {
  return String(address || "").replace(/^ebay:[^,]*,\s*/i, "");
}

module.exports = { stripEbayAddressPrefix };
