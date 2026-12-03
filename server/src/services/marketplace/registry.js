// services/marketplace/registry.js
// Adapter registry; the sync dispatcher resolves adapters by listing.platform.

const adapters = new Map();

// Contract: adapters/ebay.adapter.js; optional fields absent = opt-out.
function register(adapter) {
  if (!adapter.key) throw new Error("Marketplace adapter must have a key property");
  adapters.set(adapter.key, adapter);
}

function has(platform) {
  return adapters.has(platform);
}

function getAdapter(platform) {
  const adapter = adapters.get(platform);
  if (!adapter) throw new Error(`No marketplace adapter registered for: ${platform}`);
  return adapter;
}

// Includes unconnected platforms so GET /channels shows the full catalogue.
function list() {
  return Array.from(adapters.values()).map((adapter) => adapter.manifest);
}

function getAll() {
  return Array.from(adapters.values());
}

function get(platform) {
  return getAdapter(platform);
}

module.exports = { register, has, getAdapter, get, list, getAll };
