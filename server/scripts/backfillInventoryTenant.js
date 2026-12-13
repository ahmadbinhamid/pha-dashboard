// scripts/backfillInventoryTenant.js
// Stamps tenant_id on old stock rows: reports by default, --confirm applies.

const { runScript } = require("../src/utils/scriptCli");
require("../src/models/index");
const { backfillTenantIds } = require("../src/services/inventory.service");

void runScript(async ({ confirm, tenantId }, log) => {
  if (tenantId) throw new Error("--tenant doesn't apply: each row's product names its tenant.");
  const counts = await backfillTenantIds({ confirm });
  for (const [name, n] of Object.entries(counts)) log(`  ${name}: ${n} row(s) ${confirm ? "stamped" : "to stamp"}`);
});
