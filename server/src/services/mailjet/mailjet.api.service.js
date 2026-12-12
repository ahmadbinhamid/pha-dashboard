// services/mailjet/mailjet.api.service.js
// Pure Mailjet HTTP client (no DB); callers pass one tenant's key and secret.

const { httpError } = require("../../utils/http/httpError");
const { MAILJET, CALLBACK_VERSION } = require("../../constants/mailjet.constants");

function authHeader({ apiKey, secretKey }) {
  return `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString("base64")}`;
}

function errorDetail(body) {
  return body?.ErrorMessage || body?.ErrorInfo || body?.Messages?.[0]?.Errors?.[0]?.ErrorMessage || null;
}

// 401/403 is the tenant's keys; 429 and 5xx are worth a retry; 4xx is not.
async function request(creds, method, path, { body, query } = {}) {
  const url = new URL(`${MAILJET.BASE_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, String(value));
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { Authorization: authHeader(creds), "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(MAILJET.TIMEOUT_MS),
    });
  } catch (err) {
    throw httpError(`Mailjet unreachable: ${err.message}`, 503, { cause: err, retryable: true });
  }
  const json = await res.json().catch(() => null);
  if (res.status === 401 || res.status === 403) {
    throw httpError("Mailjet rejected this API key and secret key", 422, { code: "mailjet_auth" });
  }
  if (res.status === 429) throw httpError("Mailjet rate limit reached, retrying", 429, { retryable: true });
  if (res.status >= 500) throw httpError(`Mailjet error: HTTP ${res.status}`, 502, { retryable: true });
  // v3.1 send answers 400 with per-message results when any message fails.
  if (!res.ok && !json?.Messages) {
    throw httpError(`Mailjet error: ${errorDetail(json) || `HTTP ${res.status}`}`, 422, { body: json });
  }
  return json;
}

/** Validates the keys; returns the account's login email. */
async function verifyAccount(creds) {
  const body = await request(creds, "GET", MAILJET.USER_PATH);
  return { email: body?.Data?.[0]?.Email ?? null };
}

const domainOf = (email) => String(email).split("@")[1] ?? "";

/** The sender entry covering `email`: the address itself or "*@domain". */
async function findSender(creds, email) {
  const body = await request(creds, "GET", MAILJET.SENDER_PATH, { query: { Limit: 1000 } });
  const target = String(email).toLowerCase();
  const rows = body?.Data ?? [];
  const exact = rows.find((s) => String(s.Email).toLowerCase() === target);
  const domain = rows.find((s) => String(s.Email).toLowerCase() === `*@${domainOf(target)}` && s.Status === "Active");
  return domain ?? exact ?? null;
}

/** Registers a sender; Mailjet emails the address a link to activate it. */
async function createSender(creds, { email, name }) {
  try {
    await request(creds, "POST", MAILJET.SENDER_PATH, { body: { Email: email, Name: name || undefined, EmailType: "bulk" } });
  } catch (err) {
    // Already registered on this account: not an error, just look it up.
    if (err.status !== 422) throw err;
  }
  return findSender(creds, email);
}

/** Points each event type at `url`, updating our existing callbacks. */
async function upsertEventCallbacks(creds, url, eventTypes) {
  const body = await request(creds, "GET", MAILJET.CALLBACK_PATH, { query: { Limit: 100 } });
  const existing = new Map((body?.Data ?? []).filter((c) => !c.IsBackup).map((c) => [c.EventType, c]));
  for (const eventType of eventTypes) {
    const payload = { EventType: eventType, Url: url, Status: "alive", Version: CALLBACK_VERSION, IsBackup: false };
    const current = existing.get(eventType);
    if (current) await request(creds, "PUT", `${MAILJET.CALLBACK_PATH}/${current.ID}`, { body: payload });
    else await request(creds, "POST", MAILJET.CALLBACK_PATH, { body: payload });
  }
}

/** Removes our callbacks only, matched by URL, so others stay intact. */
async function removeEventCallbacks(creds, url) {
  const body = await request(creds, "GET", MAILJET.CALLBACK_PATH, { query: { Limit: 100 } });
  const ours = (body?.Data ?? []).filter((c) => c.Url === url);
  for (const callback of ours) await request(creds, "DELETE", `${MAILJET.CALLBACK_PATH}/${callback.ID}`);
}

/** Sends up to 50 messages; returns Mailjet's per-message results in order. */
async function sendMessages(creds, messages) {
  const body = await request(creds, "POST", MAILJET.SEND_PATH, { body: { Messages: messages } });
  return body?.Messages ?? [];
}

/** Mailjet's campaign id for a CustomCampaign name; exact match or null. */
async function findCampaignId(creds, customCampaign) {
  const body = await request(creds, "GET", MAILJET.CAMPAIGN_PATH, { query: { CustomCampaign: customCampaign } });
  // Never trust row 0: if the filter were ignored it'd be another campaign.
  return (body?.Data ?? []).find((c) => c.CustomValue === customCampaign)?.ID ?? null;
}

/** Lifetime per-message counters for one Mailjet campaign. */
async function getCampaignStats(creds, campaignId) {
  const query = { CounterSource: "Campaign", CounterTiming: "Message", CounterResolution: "Lifetime", SourceID: campaignId };
  const body = await request(creds, "GET", MAILJET.STATS_PATH, { query });
  return body?.Data?.[0] ?? null;
}

module.exports = {
  verifyAccount,
  findSender,
  createSender,
  upsertEventCallbacks,
  removeEventCallbacks,
  sendMessages,
  findCampaignId,
  getCampaignStats,
};
