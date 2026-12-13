// utils/http/redactUrl.js
// Links that act as a login (invites, unsubscribes, orders) stay out of logs.

const REDACTED = "[redacted]";
const SECRET_PARAMS = new Set(["token", "code", "state", "sig", "t"]);
// The path segment after one of these is the credential itself.
const SECRET_SEGMENT =
  /(\/(?:unsubscribe|opt-out|token|checkout-recovery|mailjet\/webhook|feedback\/public)\/)[^/?#]+/gi;

const redactQuery = (query) =>
  query
    .split("&")
    .map((pair) => {
      const [name] = pair.split("=");
      return SECRET_PARAMS.has(name.toLowerCase()) ? `${name}=${REDACTED}` : pair;
    })
    .join("&");

/** The URL with any credential in its path or query blanked out. */
function redactUrl(url) {
  const [path, ...rest] = String(url ?? "").split("?");
  const safePath = path.replace(SECRET_SEGMENT, `$1${REDACTED}`);
  return rest.length ? `${safePath}?${redactQuery(rest.join("?"))}` : safePath;
}

module.exports = { redactUrl };
