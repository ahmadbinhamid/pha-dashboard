// services/google/google.merchant.api.service.js
// Pure Merchant API HTTP layer; token+settings passed per call, never cached.

const { logger } = require("../../loaders/logging");

// v1beta was discontinued 2026-02-28; see google.datasource.service.js.
const MERCHANT_API_BASE = "https://merchantapi.googleapis.com/products/v1";

// No sandbox/prod URL split: a Google test account just changes merchant_id.

function headersFor(token) {
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

// `.status` lets circuitBreaker count 5xx/401/403 but not 4xx item errors.
async function throwForResponse(res, action) {
  const text = await res.text();
  logger.error(`[google.merchant] ${action} failed`, { status: res.status, body: text });
  const err = new Error(`Google Merchant API ${action} failed: ${res.status} ${text}`);
  err.status = res.status;
  throw err;
}

// Insert creates or fully replaces; Merchant API has no separate update verb.
async function insertProductInput(token, settings, productInput) {
  const { merchant_id, data_source_id } = settings;
  const dataSourceName = `accounts/${merchant_id}/dataSources/${data_source_id}`;
  const url =
    `${MERCHANT_API_BASE}/accounts/${merchant_id}/productInputs:insert` +
    `?dataSource=${encodeURIComponent(dataSourceName)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: headersFor(token),
    body: JSON.stringify(productInput),
  });

  if (!res.ok) await throwForResponse(res, "productInputs.insert");
  return res.json();
}

// 404 counts as success so end() stays idempotent, like ebay.adapter.js#end.
async function deleteProductInput(token, settings, productResourceName) {
  const { merchant_id, data_source_id } = settings;
  const dataSourceName = `accounts/${merchant_id}/dataSources/${data_source_id}`;
  const url =
    `${MERCHANT_API_BASE}/${productResourceName}` +
    `?dataSource=${encodeURIComponent(dataSourceName)}`;

  const res = await fetch(url, { method: "DELETE", headers: headersFor(token) });
  if (!res.ok && res.status !== 404) await throwForResponse(res, "productInputs.delete");
}

// NOTE: no documented productInputs batch endpoint; adapter loops per item.
module.exports = { insertProductInput, deleteProductInput };
