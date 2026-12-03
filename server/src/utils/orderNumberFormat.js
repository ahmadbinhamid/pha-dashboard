// utils/orderNumberFormat.js
// Pass the order's snapshotted prefix, never the tenant's current setting.

function formatOrderNumber(prefix, raw) {
  return `${prefix}-${raw}`;
}

function formatInvoiceNumber(prefix, raw) {
  return `${prefix}-${raw}`;
}

// `-(?=\d)` keeps words like "inventory" intact when the prefix is "INV".
function stripOrderNumberPrefix(search, prefixes) {
  const list = (prefixes || []).filter(Boolean).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!list.length) return String(search || "");
  const re = new RegExp(`\\b(${list.join("|")})-(?=\\d)`, "gi");
  return String(search || "").replace(re, "");
}

module.exports = { formatOrderNumber, formatInvoiceNumber, stripOrderNumberPrefix };
