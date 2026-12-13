// utils/trackedLinks.js
// Finds an email's web links and swaps them for signed click-tracking URLs.

const crypto = require("crypto");
const config = require("../config");

const HREF = /href="(https?:\/\/[^"]+)"/gi;
const SIG_LENGTH = 16;

const unescapeAttr = (v) => v.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Unique web links in order of first appearance; merge-tag links skipped. */
function extractTrackableLinks(html) {
  const seen = new Set();
  for (const [, raw] of String(html || "").matchAll(HREF)) {
    const url = unescapeAttr(raw);
    if (!url.includes("{{")) seen.add(url);
  }
  return [...seen];
}

/** Rewrites each known link via `urlFor(index)`; unknown links stay as-is. */
function rewriteTrackedLinks(html, links, urlFor) {
  if (!links?.length) return html;
  const index = new Map(links.map((url, i) => [url, i]));
  return String(html).replace(HREF, (whole, raw) => {
    const i = index.get(unescapeAttr(raw));
    return i === undefined ? whole : `href="${urlFor(i)}"`;
  });
}

const sign = (runId, index, contactId) =>
  crypto
    .createHmac("sha256", config.jwt.secret)
    .update(`click:${runId}:${index}:${contactId}`)
    .digest("base64url")
    .slice(0, SIG_LENGTH);

/** Public redirect URL for one recipient's click on link `index`. */
function clickUrl(runId, index, contactId) {
  const base = config.campaigns.publicApiUrl.replace(/\/$/, "");
  return `${base}/api/v1/campaigns/c/${runId}/${index}/${contactId}/${sign(runId, index, contactId)}`;
}

/** Constant-time check that a click URL was issued by us. */
function verifyClick(runId, index, contactId, sig) {
  const expected = Buffer.from(sign(runId, index, contactId));
  const given = Buffer.from(String(sig || ""));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

module.exports = { extractTrackableLinks, rewriteTrackedLinks, clickUrl, verifyClick };
