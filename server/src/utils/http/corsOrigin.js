// utils/http/corsOrigin.js
// Which browser origins may call the API and open sockets.

const config = require("../../config");
const domainService = require("../../services/domain.service");

// Per-tenant payment hosts can't be listed; allow any payment subdomain.
function isPaymentHost(hostname) {
  const domain = config.payment.linkDomain;
  return Boolean(domain) && (hostname === domain || hostname.endsWith(`.${domain}`));
}

/** Listed origins, payment hosts and tenants' verified domains only. */
async function isAllowedOrigin(origin) {
  const { allowedOrigins } = config.cors;
  // No Origin header: curl, mobile apps and server-to-server calls.
  if (!origin || allowedOrigins.includes(origin)) return true;
  // An empty list is refused at startup in production, so this is dev only.
  if (!allowedOrigins.length) return true;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  return isPaymentHost(url.hostname) || (await domainService.getActiveHostnames()).includes(url.hostname);
}

/** The callback form the cors package and Socket.IO both take. */
function corsOrigin(origin, cb) {
  // A failed lookup refuses the origin, never opens it.
  isAllowedOrigin(origin).then(
    (allowed) => cb(null, allowed),
    () => cb(null, false),
  );
}

module.exports = { corsOrigin, isAllowedOrigin };
