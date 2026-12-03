// utils/duplicateKey.js
// Names the unique field that collided (keyPattern), not a generic 11000.

// Unique indexes are tenant-compound, so tenant_id is never the collision.
const SCOPE_KEYS = new Set(["tenant_id"]);

function duplicateKeyField(err) {
  if (err?.code !== 11000) return null;
  const fields = Object.keys(err.keyPattern || {}).filter((k) => !SCOPE_KEYS.has(k));
  return fields[0] || null;
}

// Null for non-duplicate errors, so it doubles as test and message.
function duplicateKeyMessage(err, entity, labels = {}) {
  const field = duplicateKeyField(err);
  if (!field) return null;

  const label = labels[field] || field;
  const value = err.keyValue?.[field];
  return value === undefined || value === null
    ? `${entity} ${label} already exists`
    : `${entity} ${label} "${value}" already exists`;
}

module.exports = { duplicateKeyField, duplicateKeyMessage };
