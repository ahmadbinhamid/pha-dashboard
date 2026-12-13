// services/ebay/ebay.api.service.js
// Pure eBay API layer, no DB; app creds shared, tenant data via `settings`.

const config = require("../../config");
const { logger } = require("../../loaders/logging");
const { exposedError } = require("../../utils/http/httpError");
const { EBAY_SCOPES, currencyForMarketplace } = require("../../constants/ebay.constants");
const { httpError } = require("../../utils/http/httpError");
const { devFallbackImage } = require("../../utils/devImageFallback");
const { isInvalidGrant, reauthRequiredError } = require("../../utils/http/oauthError");

// Parsed eBay `errors`; branch on a specific code via `.hasErrorId(code)`.
class EbayApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = "EbayApiError";
    this.status = status;
    this.errors = parseEbayErrorBody(body);
  }

  hasErrorId(code) {
    return this.errors.some((e) => e.errorId === code);
  }
}

// Body may be HTML on 5xx/timeout, so fall back to an empty error list.
function parseEbayErrorBody(body) {
  try {
    const parsed = JSON.parse(body);
    return Array.isArray(parsed.errors) ? parsed.errors : [];
  } catch {
    return [];
  }
}

async function throwEbayApiError(action, res) {
  const text = await res.text();
  throw new EbayApiError(`${action} failed: ${res.status} ${text}`, { status: res.status, body: text });
}

// Strip HTML and collapse whitespace for plain-text-only fields
function toPlainText(html, maxLen = 4000) {
  return (html || "")
    // Style/script/head bodies are code, not text; drop them with their tags.
    .replace(/<(style|script|head)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

// ── Base URLs ── env override (e.g. proxy), else tenant `sandbox` flag
function apiBaseUrlFor(sandbox) {
  return config.ebay.apiBaseUrl || (sandbox ? "https://api.sandbox.ebay.com" : "https://api.ebay.com");
}
function taxonomyBaseUrlFor(sandbox) {
  return config.ebay.taxonomyBaseUrl || `${apiBaseUrlFor(sandbox)}/commerce/taxonomy/v1`;
}
function inventoryBaseFor(sandbox) {
  return `${apiBaseUrlFor(sandbox)}/sell/inventory/v1`;
}
function fulfillmentBaseFor(sandbox) {
  return `${apiBaseUrlFor(sandbox)}/sell/fulfillment/v1`;
}
function tokenEndpointFor(sandbox) {
  return `${apiBaseUrlFor(sandbox)}/identity/v1/oauth2/token`;
}

// ── Auth ── per-tenant caches so tokens never leak across tenants
const _tokenCache = new Map(); // tenantId -> { token, expiry }
const _appTokenCache = new Map(); // tenantId -> { token, expiry }

// Catalog/Taxonomy tokens are app-level (client_credentials), safe to share.
let _cachedCatalogToken = null;
let _catalogTokenExpiry = 0;
const _categoryTreeIds = new Map(); // marketplaceId -> treeId

// Called on OAuth (re)connect so an old refresh_token's token isn't reused.
function clearTokenCache(tenantId) {
  const key = String(tenantId);
  _tokenCache.delete(key);
  _appTokenCache.delete(key);
}

function credentialsConfigured(settings) {
  return !!(config.ebay.clientId && config.ebay.clientSecret && settings?.refresh_token);
}

// NOTE: null on failure by default; sync and pollers opt into the reauth throw.
async function getAccessToken(settings, { throwIfRevoked = false } = {}) {
  if (!credentialsConfigured(settings)) {
    logger.warn("[eBay] Credentials not configured — skipping token fetch");
    return null;
  }

  const key = String(settings.tenant_id);
  const now = Date.now();
  const cached = _tokenCache.get(key);
  if (cached && now < cached.expiry - 30_000) return cached.token;

  const credentials = Buffer.from(`${config.ebay.clientId}:${config.ebay.clientSecret}`).toString("base64");

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: settings.refresh_token,
    scope: `${EBAY_SCOPES.SELL_INVENTORY} ${EBAY_SCOPES.SELL_ACCOUNT} ${EBAY_SCOPES.SELL_FULFILLMENT}`,
  });

  const res = await fetch(tokenEndpointFor(settings.sandbox), {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    logger.error(`[eBay] Token fetch failed for tenant ${key}: ${res.status} ${text}`);
    if (throwIfRevoked && isInvalidGrant(text)) {
      throw reauthRequiredError(`eBay token refresh failed: ${res.status} ${text}`, res.status);
    }
    return null;
  }

  const data = await res.json();
  _tokenCache.set(key, { token: data.access_token, expiry: now + (data.expires_in || 7200) * 1000 });
  return data.access_token;
}

// NOTE: 401 because a null token means eBay refused the refresh (auth).
async function requireUserToken(settings, failMessage) {
  const token = await getAccessToken(settings, { throwIfRevoked: true });
  if (!token) throw httpError(failMessage, 401);
  return token;
}

async function getAppToken(settings) {
  const key = String(settings?.tenant_id);
  const now = Date.now();
  const cached = _appTokenCache.get(key);
  if (cached && now < cached.expiry - 30_000) return cached.token;

  if (!credentialsConfigured(settings)) {
    logger.warn("[eBay] Credentials not configured — skipping notification token fetch");
    return null;
  }

  const credentials = Buffer.from(`${config.ebay.clientId}:${config.ebay.clientSecret}`).toString("base64");

  // refresh_token grant so the notification scope rides on existing consent
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: settings.refresh_token,
    scope: EBAY_SCOPES.NOTIFICATION_SUBSCRIPTION,
  });

  const res = await fetch(tokenEndpointFor(settings.sandbox), {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    logger.error(`[eBay] Notification token fetch failed for tenant ${key}: ${res.status} ${text}`);
    return null;
  }

  const data = await res.json();
  _appTokenCache.set(key, { token: data.access_token, expiry: now + (data.expires_in || 7200) * 1000 });
  return data.access_token;
}

// Process-wide app token, always PRODUCTION (sandbox taxonomy is broken).
async function getCatalogToken() {
  const now = Date.now();
  if (_cachedCatalogToken && now < _catalogTokenExpiry - 30_000) return _cachedCatalogToken;

  if (!config.ebay.clientId || !config.ebay.clientSecret) {
    logger.warn("[eBay] App credentials not configured — skipping catalog token fetch");
    return null;
  }

  const credentials = Buffer.from(`${config.ebay.clientId}:${config.ebay.clientSecret}`).toString("base64");

  const body = new URLSearchParams({ grant_type: "client_credentials", scope: EBAY_SCOPES.BASE });

  // Catalog/Taxonomy calls are never sandboxed: always production.
  const res = await fetch(tokenEndpointFor(false), {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    // Never log the Basic auth header or secret, only App ID and eBay's body.
    let isInvalidClient = false;
    try {
      isInvalidClient = JSON.parse(text)?.error === "invalid_client";
    } catch {
      // Not JSON — fall through, treated as a generic failure below.
    }

    if (isInvalidClient) {
      logger.error(
        `[eBay] Catalog token fetch rejected (invalid_client) for App ID "${config.ebay.clientId}" — ` +
          "taxonomy/catalog calls require PRODUCTION eBay app keys (App ID + Cert ID) even when the " +
          "tenant itself is sandbox-connected. Check EBAY_CLIENT_ID/EBAY_CLIENT_SECRET are your app's " +
          "PRODUCTION keyset, not the Sandbox one.",
      );
      const err = new Error(
        "eBay rejected the configured app credentials (invalid_client). Catalog/taxonomy calls require " +
          "PRODUCTION eBay app keys (App ID + Cert ID), even for an otherwise sandbox-connected tenant.",
      );
      // err.status makes systemfailure() return 502, not 500.
      err.status = 502;
      err.code = "EBAY_APP_CREDENTIALS_REJECTED";
      throw err;
    }

    logger.error(`[eBay] Catalog token fetch failed: ${res.status} ${text}`);
    return null;
  }

  const data = await res.json();
  _cachedCatalogToken = data.access_token;
  _catalogTokenExpiry = now + (data.expires_in || 7200) * 1000;
  return _cachedCatalogToken;
}

// eBay rotates notification keys rarely; an hour bounds a revoked key's life.
const PUBLIC_KEY_TTL_MS = 60 * 60 * 1000;
const _publicKeyCache = new Map(); // kid -> { pem, digest, expiry }

// eBay sends the PEM on one line; rebuild it in standard 64-char lines.
function toPem(key) {
  const body = key.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, "").replace(/\s+/g, "");
  return `-----BEGIN PUBLIC KEY-----\n${body.match(/.{1,64}/g).join("\n")}\n-----END PUBLIC KEY-----\n`;
}

/** eBay's public key for a notification signature `kid`; null if unknown. */
async function getNotificationPublicKey(kid) {
  const cached = _publicKeyCache.get(kid);
  if (cached && Date.now() < cached.expiry) return cached;

  // App-level notifications are signed by the production keyset.
  const token = await getCatalogToken();
  if (!token) return null;
  const res = await fetch(`${apiBaseUrlFor(false)}/commerce/notification/v1/public_key/${encodeURIComponent(kid)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    logger.warn(`[eBay] Notification public key ${kid} fetch failed: ${res.status}`);
    return null;
  }
  const data = await res.json();
  const entry = { pem: toPem(data.key), digest: (data.digest || "SHA1").toLowerCase(), expiry: Date.now() + PUBLIC_KEY_TTL_MS };
  _publicKeyCache.set(kid, entry);
  return entry;
}

// ── Helpers ──

const MARKETPLACE_LANGUAGE = {
  EBAY_US: "en-US",
  EBAY_AU: "en-AU",
  EBAY_GB: "en-GB",
  EBAY_DE: "de-DE",
  EBAY_FR: "fr-FR",
};

function ebayHeaders(token, marketplaceId, extra = {}) {
  const contentLanguage = MARKETPLACE_LANGUAGE[marketplaceId] || "en-US";
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "Content-Language": contentLanguage,
    "Accept-Language": contentLanguage,
    "X-EBAY-C-MARKETPLACE-ID": marketplaceId,
    ...extra,
  };
}

async function upsertInventoryItem(token, settings, inventoryItem) {
  const { sku } = inventoryItem;

  const imageUrls = inventoryItem.product?.imageUrls || [];
  if (!imageUrls.length) {
    throw httpError(
      "No HTTPS image URLs found. Add images to the listing's Photos section and ensure UPLOADS_URL in .env is set to your public HTTPS URL (e.g. https://yourdomain.com/uploads).",
      400,
    );
  }

  const res = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/inventory_item/${encodeURIComponent(sku)}`,
    {
      method: "PUT",
      headers: ebayHeaders(token, settings.marketplace_id),
      body: JSON.stringify(inventoryItem),
    },
  );

  if (!res.ok) {
    await throwEbayApiError("upsert inventory_item", res);
  }
  return { ok: true };
}

// ── Resolved-based builders (EbayAdapter / MarketplaceListing path) ──

function resolveImageUrls(photos, settings) {
  const uploadsUrl = config.uploads.url;
  const allUrls = (photos || [])
    .filter((a) => a && a.type === "image" && (a.url || a.file_name))
    .map((a) => {
      if (a.url && a.url.startsWith("http")) return a.url;
      const name = a.file_name;
      if (!name) return null;
      return `${uploadsUrl}/${name}`;
    })
    .filter(Boolean)
    .slice(0, 12);

  const httpsUrls = allUrls.filter((url) => url.startsWith("https://"));

  if (httpsUrls.length > 0) return httpsUrls;

  // Sandbox listings aren't real, so the shared dev placeholder is safe there.
  const fallback = settings?.sandbox ? devFallbackImage() : null;
  if (fallback) {
    if (allUrls.length > 0) {
      logger.warn(
        `[eBay] resolveImageUrls: ${allUrls.length} image(s) found but none are HTTPS — ` +
        `using fallback image for sandbox. In production set UPLOADS_URL to your public HTTPS URL.`,
      );
    }
    return [fallback.url];
  }

  if (allUrls.length > 0) {
    logger.warn(
      `[eBay] resolveImageUrls: ${allUrls.length} image(s) found but none are HTTPS. ` +
      `Set UPLOADS_URL to your public HTTPS URL (e.g. https://yourdomain.com/uploads).`,
    );
  }

  return [];
}

// USED -> USED_EXCELLENT (4000-6000 are media-only grades); throws if unset.
function normalizeCondition(condition, sku = null) {
  if (!condition) {
    const err = new Error(`Item condition is required${sku ? ` for SKU ${sku}` : ""} — set a condition before publishing to eBay`);
    // 400 = data problem, so it never trips the circuit breaker.
    err.status = 400;
    throw err;
  }
  if (condition === "USED") return "USED_EXCELLENT";
  return condition;
}

// Vehicle aspects from Product.vehicle, not fitment: eBay aspects are 1-value.
function buildVehicleAspects(product) {
  const vehicle = product?.vehicle;
  if (!vehicle || (!vehicle.make && !vehicle.model)) return {};

  const aspects = {};
  if (vehicle.make) aspects["Make"] = [String(vehicle.make).trim()];
  if (vehicle.model) aspects["Model"] = [String(vehicle.model).trim()];
  if (vehicle.model_code) aspects["Series"] = [String(vehicle.model_code).trim()];
  if (vehicle.year_from != null) {
    const yearTo = vehicle.year_to != null ? vehicle.year_to : vehicle.year_from;
    aspects["Year"] = [yearTo !== vehicle.year_from ? `${vehicle.year_from}-${yearTo}` : String(vehicle.year_from)];
  }
  return aspects;
}

const positive = (value) => (Number(value) > 0 ? Number(value) : null);

// Partial dimensions or zero values make eBay fail with a bare 25001 500.
function buildPackageWeightAndSize(pkg) {
  const length = positive(pkg?.length);
  const width = positive(pkg?.width);
  const height = positive(pkg?.height);
  const weight = positive(pkg?.weight);
  const dimensions = length && width && height ? { length, width, height, unit: "CENTIMETER" } : null;
  if (!dimensions && !weight) return null;
  return {
    ...(dimensions ? { dimensions } : {}),
    ...(weight ? { weight: { value: weight, unit: "KILOGRAM" } } : {}),
  };
}

function buildInventoryItemFromResolved(resolved, quantity = 0, conditionOverride = null, settings = null) {
  const { sku, title, description, brand, photos, listing, product, authenticity } = resolved;
  const imageUrls = resolveImageUrls(photos, settings);
  const condition = conditionOverride || normalizeCondition(resolved.condition, sku);

  // eBay requires brand/mpn as a pair (error 25002), so default the missing side.
  const specs = listing.item_specifics || {};
  const resolvedBrand = (specs.brand || brand || "").trim();
  // Empty listing MPN inherits the product's.
  const resolvedMpn = (specs.mpn || product?.mpn || "").trim();

  const hasBrand = !!resolvedBrand;
  const hasMpn = !!resolvedMpn;
  const productBrand = hasBrand ? resolvedBrand : hasMpn ? "Unbranded" : null;
  const productMpn = hasMpn ? resolvedMpn : hasBrand ? "Does Not Apply" : null;

  // Map stored item_specifics to eBay aspect format
  const aspects = {};
  if (productBrand) aspects["Brand"] = [productBrand];
  if (productMpn) aspects["Manufacturer Part Number"] = [productMpn];
  const rawSpn = specs.superseded_part_number;
  const spnArr = (Array.isArray(rawSpn) ? rawSpn : rawSpn != null ? [rawSpn] : [])
    .map((s) => (s == null ? "" : String(s).trim()))
    .filter((s) => s !== "" && s !== "null");
  // SPN is single-value on eBay (25002), so only the first entry is sent.
  if (spnArr.length > 0) aspects["Superseded Part Number"] = [spnArr[0]];
  // Authenticity/warranty fields override dynamic aspects of the same name
  if (authenticity) aspects["Authenticity"] = [String(authenticity)];
  if (specs.warranty) aspects["Warranty"] = [String(specs.warranty)];

  // Vehicle aspects from product.vehicle; see buildVehicleAspects re fitment.
  const vehicleAspects = buildVehicleAspects(product);
  for (const [name, value] of Object.entries(vehicleAspects)) {
    if (!aspects[name]) aspects[name] = value;
  }

  // Dynamic aspects from Taxonomy API (stored as Map on listing document)
  const dynamicAspects = specs.aspects instanceof Map
    ? Object.fromEntries(specs.aspects)
    : (typeof specs.aspects === "object" && specs.aspects !== null ? specs.aspects : {});
  for (const [name, value] of Object.entries(dynamicAspects)) {
    if (value && !aspects[name]) aspects[name] = [String(value)];
  }

  // Resolved package: the listing's, else the product's (null when neither).
  const packageWeightAndSize = buildPackageWeightAndSize(resolved.package);

  return {
    sku,
    // null = untracked stock: omit availability rather than guess eBay's qty.
    ...(quantity != null ? { availability: { shipToLocationAvailability: { quantity } } } : {}),
    condition,
    ...(packageWeightAndSize ? { packageWeightAndSize } : {}),
    product: {
      title,
      // Plain text, max 4000; the full HTML goes in the offer's listingDescription.
      description: toPlainText(description || title) || title,
      imageUrls,
      // Brand and MPN must be paired; eBay rejects one alone (error 25002)
      ...(productBrand ? { brand: productBrand, mpn: productMpn } : {}),
      ...(Object.keys(aspects).length > 0 ? { aspects } : {}),
    },
  };
}

function buildOfferFromResolved(resolved, settings, quantity = 1) {
  const { sku, price, description, title, listing } = resolved;
  // Listing category, else the tenant's mapping.
  const categoryId = resolved.category?.id || listing.ebay_category_id;

  // Policy IDs: listing-level override ?? this tenant's connection default
  const fulfillmentPolicyId = listing.fulfillment_policy_id || settings.fulfillment_policy_id;
  const paymentPolicyId = listing.payment_policy_id || settings.payment_policy_id;
  const returnPolicyId = listing.return_policy_id || settings.return_policy_id;
  const merchantLocationKey = listing.merchant_location_key || settings.merchant_location_key;

  // Currency follows the tenant's marketplace (not a fixed AUD).
  const currency = currencyForMarketplace(settings.marketplace_id);

  // require_immediate_payment comes from the Seller Hub payment policy.

  return {
    sku,
    marketplaceId: settings.marketplace_id,
    format: listing.format || "FIXED_PRICE",
    // null = untracked stock; leave eBay's quantity alone.
    ...(quantity != null ? { availableQuantity: quantity } : {}),
    ...(categoryId ? { categoryId } : {}),
    listingDescription: description || title,
    pricingSummary: {
      price: { value: String(price || 0), currency },
    },
    listingPolicies: {
      ...(fulfillmentPolicyId ? { fulfillmentPolicyId } : {}),
      ...(paymentPolicyId ? { paymentPolicyId } : {}),
      ...(returnPolicyId ? { returnPolicyId } : {}),
      ...(listing.accept_best_offer ? {
        bestOfferTerms: {
          bestOfferEnabled: true,
          ...(listing.min_best_offer != null ? {
            autoDeclinePrice: { value: String(listing.min_best_offer), currency },
          } : {}),
        },
      } : {}),
    },
    ...(merchantLocationKey ? { merchantLocationKey } : {}),
  };
}

async function createOffer(token, settings, offerBody) {
  const res = await fetch(`${inventoryBaseFor(settings.sandbox)}/offer`, {
    method: "POST",
    headers: ebayHeaders(token, settings.marketplace_id),
    body: JSON.stringify(offerBody),
  });

  if (!res.ok) await throwEbayApiError("createOffer", res);

  const data = await res.json();
  return data.offerId;
}

async function updateOffer(token, settings, offerId, offerBody) {
  const res = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/offer/${encodeURIComponent(offerId)}`,
    {
      method: "PUT",
      headers: ebayHeaders(token, settings.marketplace_id),
      body: JSON.stringify(offerBody),
    },
  );

  if (!res.ok) await throwEbayApiError("updateOffer", res);
  return { ok: true };
}

// ── Step 3: Publish ──

async function publishOffer(token, settings, offerId) {
  const res = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/offer/${encodeURIComponent(offerId)}/publish`,
    {
      method: "POST",
      headers: ebayHeaders(token, settings.marketplace_id),
      body: JSON.stringify({}),
    },
  );

  if (!res.ok) await throwEbayApiError("publishOffer", res);

  const data = await res.json();
  return data.listingId;
}

async function getOffer(token, settings, offerId) {
  const res = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/offer/${encodeURIComponent(offerId)}`,
    { method: "GET", headers: ebayHeaders(token, settings.marketplace_id) },
  );

  if (!res.ok) await throwEbayApiError("getOffer", res);
  return res.json();
}

// Deletes an offer; an already-gone one (404) counts as done.
async function deleteOffer(token, settings, offerId) {
  const res = await fetch(`${inventoryBaseFor(settings.sandbox)}/offer/${encodeURIComponent(offerId)}`, {
    method: "DELETE",
    headers: ebayHeaders(token, settings.marketplace_id),
  });
  if (!res.ok && res.status !== 404) await throwEbayApiError("deleteOffer", res);
  return { ok: true };
}

// Price and quantity only, without replacing the whole inventory item.
async function updatePriceQuantity(token, settings, { sku, offerId, quantity, price }) {
  const res = await fetch(`${inventoryBaseFor(settings.sandbox)}/bulk_update_price_quantity`, {
    method: "POST",
    headers: ebayHeaders(token, settings.marketplace_id),
    body: JSON.stringify({
      requests: [
        {
          sku,
          shipToLocationAvailability: { quantity },
          offers: [{ offerId, availableQuantity: quantity, ...(price ? { price } : {}) }],
        },
      ],
    }),
  });
  if (!res.ok) await throwEbayApiError("bulk_update_price_quantity", res);
  // The call is 200 even when the item fails; each result carries its own status.
  const [result] = (await res.json()).responses ?? [];
  if (result && result.statusCode >= 400) {
    throw new EbayApiError(`bulk_update_price_quantity failed: ${result.statusCode}`, {
      status: result.statusCode,
      body: JSON.stringify({ errors: result.errors ?? [] }),
    });
  }
  return { ok: true };
}

// Read-only GET; 404 comes back as { status: 404, body: null }, never throws.
async function ebayGet(token, settings, path) {
  const res = await fetch(`${inventoryBaseFor(settings.sandbox)}${path}`, {
    headers: ebayHeaders(token, settings.marketplace_id),
  });
  if (res.status === 404) return { status: 404, body: null };
  if (!res.ok) await throwEbayApiError(`GET ${path}`, res);
  return { status: res.status, body: await res.json() };
}

const getInventoryItem = (token, settings, sku) => ebayGet(token, settings, `/inventory_item/${encodeURIComponent(sku)}`);

const getOffersForSku = (token, settings, sku) => ebayGet(token, settings, `/offer?sku=${encodeURIComponent(sku)}`);

// Ends the live listing but keeps the offer, so publishOffer can relist it.
async function withdrawOffer(token, settings, offerId) {
  const res = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/offer/${encodeURIComponent(offerId)}/withdraw`,
    { method: "POST", headers: ebayHeaders(token, settings.marketplace_id), body: JSON.stringify({}) },
  );

  if (!res.ok) await throwEbayApiError("withdrawOffer", res);
  return { ok: true };
}

// ── Delete ──

async function deleteProduct(settings, sku, offerId = null) {
  if (!credentialsConfigured(settings)) {
    logger.warn("[eBay] deleteProduct skipped — credentials not configured");
    return { skipped: true };
  }

  const token = await getAccessToken(settings);
  if (!token) return { error: "Could not obtain access token", status: 401 };

  try {
    // Offer first: eBay blocks deleting an item that still has one.
    if (offerId) {
      try {
        await deleteOffer(token, settings, offerId);
      } catch (err) {
        logger.error(`[eBay] deleteProduct withdraw offer ${offerId} failed: ${err.message}`);
        return { error: `withdraw offer failed: ${err.message}`, status: err.status };
      }
      logger.info(`[eBay] offer withdrawn: ${offerId}`);
    }

    // Step 2 — delete the inventory item
    const res = await fetch(
      `${inventoryBaseFor(settings.sandbox)}/inventory_item/${encodeURIComponent(sku)}`,
      { method: "DELETE", headers: ebayHeaders(token, settings.marketplace_id) },
    );

    if (!res.ok && res.status !== 404) {
      const text = await res.text();
      logger.error(`[eBay] deleteProduct ${sku} failed: ${res.status} ${text}`);
      return { error: `${res.status}: ${text}`, status: res.status };
    }

    logger.info(`[eBay] inventory_item deleted: ${sku}`);
    return { ok: true };
  } catch (err) {
    logger.error(`[eBay] deleteProduct error: ${err.message}`);
    return { error: err.message, cause: err };
  }
}

// ── Merchant Location ──

// Lists merchant locations; used post-OAuth to fill merchant_location_key.
async function getInventoryLocations(token, settings) {
  const res = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/location?limit=100`,
    { headers: ebayHeaders(token, settings.marketplace_id) },
  );

  if (!res.ok) await throwEbayApiError("getInventoryLocations", res);

  const body = await res.json();
  return body.locations || [];
}

async function ensureLocation(token, settings) {
  const key = settings.merchant_location_key;
  if (!key) throw httpError("This tenant has no merchant_location_key set — configure it in eBay settings first", 422);

  const checkRes = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/location/${encodeURIComponent(key)}`,
    { headers: ebayHeaders(token, settings.marketplace_id) },
  );

  if (checkRes.ok) {
    logger.debug(`[eBay] merchant location "${key}" already exists`);
    return;
  }

  if (checkRes.status !== 404) {
    await throwEbayApiError(`GET location/${key}`, checkRes);
  }

  // Location doesn't exist — build from this tenant's warehouse address
  const missing = [];
  if (!settings.warehouse_street) missing.push("warehouse_street");
  if (!settings.warehouse_city) missing.push("warehouse_city");
  if (!settings.warehouse_state) missing.push("warehouse_state");
  if (!settings.warehouse_postcode) missing.push("warehouse_postcode");

  if (missing.length) {
    throw httpError(
      `Merchant location "${key}" does not exist on eBay and cannot be auto-created. ` +
      `Set these fields in this tenant's eBay settings: ${missing.join(", ")}`,
      422,
    );
  }

  const body = {
    location: {
      address: {
        addressLine1: settings.warehouse_street,
        city: settings.warehouse_city,
        stateOrProvince: settings.warehouse_state,
        postalCode: settings.warehouse_postcode,
        country: settings.warehouse_country,
      },
    },
    locationTypes: ["WAREHOUSE"],
    name: key,
    merchantLocationStatus: "ENABLED",
    ...(settings.warehouse_phone ? { phone: settings.warehouse_phone } : {}),
  };

  const createRes = await fetch(
    `${inventoryBaseFor(settings.sandbox)}/location/${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: ebayHeaders(token, settings.marketplace_id),
      body: JSON.stringify(body),
    },
  );

  if (!createRes.ok) {
    await throwEbayApiError(`Create merchant location "${key}"`, createRes);
  }

  logger.info(`[eBay] merchant location created: "${key}" (${settings.warehouse_city}, ${settings.warehouse_state})`);
}

// ── Fulfillment / Orders ──

async function getOrders(settings, { limit = 50, offset = 0 } = {}) {
  const token = await requireUserToken(settings, "[eBay] getOrders: could not obtain access token");

  const url = `${fulfillmentBaseFor(settings.sandbox)}/order?filter=orderfulfillmentstatus%3A%7BNOT_STARTED%7CIN_PROGRESS%7D&limit=${limit}&offset=${offset}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-EBAY-C-MARKETPLACE-ID": settings.marketplace_id,
    },
  });

  if (!res.ok) {
    // Thrown so auth/scope failures fail the job, not return "no orders".
    await throwEbayApiError("[eBay] getOrders", res);
  }

  return res.json();
}

// Walks all getOrders pages (capped) so a backlog isn't silently dropped.
const MAX_ORDER_PAGES = 100; // 100 * 200 = 20,000 open orders — generous ceiling
async function getAllOpenOrders(settings, { pageSize = 200 } = {}) {
  const orders = [];
  let offset = 0;

  for (let page = 0; page < MAX_ORDER_PAGES; page++) {
    const data = await getOrders(settings, { limit: pageSize, offset });
    const batch = data.orders || [];
    orders.push(...batch);

    const total = typeof data.total === "number" ? data.total : orders.length;
    offset += pageSize;
    if (orders.length >= total || batch.length < pageSize) break;
  }

  return orders;
}

// Bulk-fetch all inventory items for the poller diff; page cap fails loudly.
const MAX_INVENTORY_PAGES = 500; // 500 * 100 = 50,000 items — generous ceiling
// complete:false = short page; callers skip delete-if-missing that cycle.
async function getAllInventoryItems(settings, { pageSize = 100 } = {}) {
  const token = await requireUserToken(settings, "[eBay] getAllInventoryItems: could not obtain access token");

  const items = [];
  let offset = 0;
  let reportedTotal = null;

  for (let page = 0; page < MAX_INVENTORY_PAGES; page++) {
    const res = await fetch(
      `${inventoryBaseFor(settings.sandbox)}/inventory_item?limit=${pageSize}&offset=${offset}`,
      { headers: ebayHeaders(token, settings.marketplace_id) },
    );

    if (!res.ok) {
      await throwEbayApiError("[eBay] getAllInventoryItems", res);
    }

    const data = await res.json();
    const batch = data.inventoryItems || [];
    if (typeof data.total === "number") reportedTotal = data.total;
    items.push(...batch);

    if (batch.length < pageSize) {
      const complete = reportedTotal == null || items.length >= reportedTotal;
      return { items, complete };
    }
    offset += pageSize;
  }

  throw new Error(
    `[eBay] getAllInventoryItems: exceeded ${MAX_INVENTORY_PAGES} pages (${MAX_INVENTORY_PAGES * pageSize} items) — aborting, offset pagination may not be terminating`,
  );
}

// ── Taxonomy ── app token; trees are per marketplace, not per tenant

async function getDefaultCategoryTreeId(marketplaceId = "EBAY_AU") {
  if (_categoryTreeIds.has(marketplaceId)) return _categoryTreeIds.get(marketplaceId);

  const token = await getCatalogToken();
  const res = await fetch(
    `${taxonomyBaseUrlFor(false)}/get_default_category_tree_id?marketplace_id=${encodeURIComponent(marketplaceId)}`,
    { headers: ebayHeaders(token, marketplaceId) },
  );
  if (!res.ok) {
    const text = await res.text();
    logger.error(`[eBay] getDefaultCategoryTreeId failed: ${res.status} ${text}`);
    throw exposedError(`Failed to resolve eBay category tree: ${res.status}`);
  }
  const data = await res.json();
  _categoryTreeIds.set(marketplaceId, data.categoryTreeId);
  logger.debug(`[eBay] Category tree ID for ${marketplaceId}: ${data.categoryTreeId}`);
  return data.categoryTreeId;
}

async function getItemAspectsForCategory(categoryId, marketplaceId = "EBAY_AU") {
  const token = await getCatalogToken();
  const treeId = await getDefaultCategoryTreeId(marketplaceId);
  const res = await fetch(
    `${taxonomyBaseUrlFor(false)}/category_tree/${treeId}/get_item_aspects_for_category?category_id=${encodeURIComponent(categoryId)}`,
    { headers: ebayHeaders(token, marketplaceId) },
  );
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 400) {
      logger.warn(`[eBay] getItemAspectsForCategory(${categoryId}) bad category ID: ${text}`);
      return [];
    }
    logger.error(`[eBay] getItemAspectsForCategory(${categoryId}) failed: ${res.status} ${text}`);
    throw exposedError(`Failed to fetch category aspects: ${res.status}`);
  }
  const data = await res.json();
  const aspects = (data.aspects || []).map((a) => ({
    name: a.localizedAspectName,
    required: a.aspectConstraint?.aspectRequired === true,
    mode: a.aspectConstraint?.aspectMode || "FREE_TEXT",
    cardinality: a.aspectConstraint?.itemToAspectCardinality || "SINGLE",
    values: (a.aspectValues || []).map((v) => v.localizedValue),
  }));
  logger.info(`[eBay] Fetched ${aspects.length} aspects for category ${categoryId}`);
  return aspects;
}

module.exports = {
  EbayApiError,
  credentialsConfigured,
  getAccessToken,
  getAppToken,
  getNotificationPublicKey,
  getCatalogToken,
  tokenEndpointFor,
  clearTokenCache,
  getOrders,
  getAllOpenOrders,
  getAllInventoryItems,
  ebayHeaders,
  apiBaseUrlFor,
  inventoryBaseFor,
  buildInventoryItemFromResolved,
  normalizeCondition,
  upsertInventoryItem,
  buildOfferFromResolved,
  createOffer,
  updateOffer,
  publishOffer,
  getOffer,
  deleteOffer,
  updatePriceQuantity,
  getInventoryItem,
  getOffersForSku,
  withdrawOffer,
  deleteProduct,
  getInventoryLocations,
  ensureLocation,
  getDefaultCategoryTreeId,
  getItemAspectsForCategory,
};
