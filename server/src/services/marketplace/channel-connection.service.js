// services/marketplace/channel-connection.service.js
// Shared ChannelConnection reads, so adapters never touch the model.

const ChannelConnection = require("../../models/ChannelConnection");

/** Lean connection row or null; `withTokens` adds ciphertexts. */
async function findConnection(tenantId, platform, { withTokens = false } = {}) {
  const query = ChannelConnection.findOne({ tenant_id: tenantId, platform });
  if (withTokens) query.select("+access_token_ct +refresh_token_ct");
  return (await query.lean()) || null;
}

/** Every connection a tenant has, tokens never included. */
async function listConnections(tenantId) {
  return ChannelConnection.find({ tenant_id: tenantId })
    .select("platform status status_reason connected_at last_error last_success_at disabled_at")
    .sort({ platform: 1 })
    .lean();
}

module.exports = { findConnection, listConnections };
