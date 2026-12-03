// scripts/migrateEbaySettingsToChannelConnection.js
// Bulk EbaySettings -> ChannelConnection; idempotent, safe to re-run.

const {
  fieldsFromLegacy,
  migrateFromLegacy,
  listLegacySettings,
  findTenantIdsWithConnection,
} = require("../src/services/ebay/ebay.settings.service");

/** Exported so the test drives it on a live connection, not a subprocess. */
async function run({ dryRun = false, tenantId = null, log = console.log, logError = console.error } = {}) {
  const legacyDocs = await listLegacySettings({ tenantId });
  if (!legacyDocs.length) {
    log(tenantId ? `No EbaySettings row found for tenant ${tenantId}` : "No EbaySettings rows found — nothing to migrate");
    return { migrated: 0, skipped: 0, errored: 0 };
  }

  log(`Found ${legacyDocs.length} EbaySettings row(s) to consider`);
  const connected = await findTenantIdsWithConnection(legacyDocs.map((d) => d.tenant_id));
  let migrated = 0;
  let skipped = 0;
  let errored = 0;

  for (const legacy of legacyDocs) {
    const rowTenantId = legacy.tenant_id;
    if (connected.has(String(rowTenantId))) {
      log(`  [SKIP] tenant ${rowTenantId}: ChannelConnection already exists`);
      skipped++;
      continue;
    }
    if (dryRun) {
      const fields = fieldsFromLegacy(legacy);
      log(`  [DRY RUN] would create ChannelConnection for tenant ${rowTenantId}: status=${fields.status}, marketplace_id=${fields.marketplace_id}`);
      migrated++;
      continue;
    }
    try {
      // Same upsert as the lazy per-tenant path, so the two can't drift.
      const conn = await migrateFromLegacy(rowTenantId);
      if (!conn) {
        log(`  [SKIP] tenant ${rowTenantId}: EbaySettings row gone (raced with a delete?)`);
        skipped++;
        continue;
      }
      log(`  [OK] tenant ${rowTenantId}: migrated (status=${conn.status})`);
      migrated++;
    } catch (err) {
      logError(`  [ERROR] tenant ${rowTenantId}: ${err.message}`);
      errored++;
    }
  }

  log(`\nDone — ${migrated} ${dryRun ? "would be migrated" : "migrated"}, ${skipped} skipped (already migrated), ${errored} errored.`);
  return { migrated, skipped, errored };
}

module.exports = { run };

if (require.main === module) {
  require("dotenv").config();
  const mongoose = require("mongoose");
  const config = require("../src/config");
  require("../src/models/index");

  const dryRun = process.argv.includes("--dry-run");
  const tenantArg = process.argv.find((a) => a.startsWith("--tenant="));
  const tenantId = tenantArg ? tenantArg.split("=")[1] : null;

  (async () => {
    await mongoose.connect(config.mongoUri);
    console.log(`Connected to MongoDB${dryRun ? " (--dry-run: no writes will be made)" : ""}`);
    await run({ dryRun, tenantId });
    await mongoose.disconnect();
  })().catch((err) => {
    console.error("migrateEbaySettingsToChannelConnection failed:", err);
    process.exit(1);
  });
}
