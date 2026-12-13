// scripts/backfillImageVariants.js
// WebP variants for pre-resize uploads. [--confirm] [--tenant=<id>]

const { runScript } = require("../src/utils/scriptCli");
const { backfillImageVariants } = require("../src/services/image-variant.service");

function printTotals(log, totals, dryRun) {
  log(`  scanned ${totals.scanned} | ${dryRun ? "would resize" : "resized"} ${totals.processed}`
    + ` | original missing ${totals.missing} | failed ${totals.failed}`);
}

void runScript(async ({ dryRun, tenantId }, log) => {
  const totals = await backfillImageVariants({
    dryRun,
    tenantId,
    onBatch: (running) => printTotals(log, running, dryRun),
  });
  log("\n== Done");
  printTotals(log, totals, dryRun);
  if (dryRun) log("\nDry run: nothing written. Re-run with --confirm to apply.");
});
