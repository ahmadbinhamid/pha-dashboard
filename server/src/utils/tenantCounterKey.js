// utils/tenantCounterKey.js
// Null and undefined tenantId share one Counter key to avoid split sequences.
function tenantCounterKey(tenantId, name) {
  return `${tenantId ?? "none"}:${name}`;
}

module.exports = { tenantCounterKey };
