// utils/platformRequest.js
// Who did a console action, and from where, for the audit log.

// Express reports IPv4 clients on a dual-stack socket as ::ffff:a.b.c.d.
const normaliseIp = (ip) => String(ip || "").replace(/^::ffff:/, "");

const USER_AGENT_MAX = 300;

function actorOf(req) {
  return {
    user: req.user ?? null,
    ip: req.ip ?? null,
    userAgent: String(req.get?.("user-agent") || "").slice(0, USER_AGENT_MAX) || null,
  };
}

/** page/limit to skip/limit plus the echo fields lists return. */
function pageOf({ page, limit }) {
  return { page, limit, skip: (page - 1) * limit };
}

function paged({ items, total }, { page, limit }) {
  return { items, total, page, pageSize: limit, totalPages: Math.ceil(total / limit) };
}

module.exports = { normaliseIp, actorOf, pageOf, paged };
