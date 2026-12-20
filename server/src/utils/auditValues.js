// utils/auditValues.js
// Shapes the before/after values an audit entry stores.

const { AUDIT_REDACT_KEYS, AUDIT_BODY_MAX_CHARS } = require("../constants/platform.constants");

const REDACT = new Set(AUDIT_REDACT_KEYS);
const REDACTED = "[redacted]";

const comparable = (value) => JSON.stringify(value ?? null);

/** Only the fields that changed, as { before, after }; null when none did. */
function changedFields(before, after, fields) {
  const was = {};
  const now = {};
  for (const field of fields) {
    if (comparable(before?.[field]) === comparable(after?.[field])) continue;
    was[field] = before?.[field] ?? null;
    now[field] = after?.[field] ?? null;
  }
  return Object.keys(now).length ? { before: was, after: now } : null;
}

// Keys holding secrets anywhere in the tree are replaced, not dropped.
function redact(value, depth = 0) {
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, REDACT.has(k.toLowerCase()) ? REDACTED : redact(v, depth + 1)]),
  );
}

/** A request body safe and small enough to keep forever. */
function auditableBody(body) {
  if (body === undefined || body === null) return null;
  const safe = redact(body);
  const text = JSON.stringify(safe);
  if (!text || text === "{}") return null;
  return text.length > AUDIT_BODY_MAX_CHARS ? { truncated: text.slice(0, AUDIT_BODY_MAX_CHARS) } : safe;
}

module.exports = { changedFields, auditableBody };
