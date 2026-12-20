// scripts/cleanNotFoundProbes.js
// Deletes bot probes from the 404 log: reports by default, or --confirm.

const { runScript } = require("../src/utils/scriptCli");
const { previewProbes, deleteProbes } = require("../src/services/seo/not-found.service");

void runScript(async ({ confirm, tenantId }, log) => {
  const { matched, total, sample } = await previewProbes({ tenantId });
  log(`== ${matched} of ${total} logged paths are bot probes`);
  for (const { path, hits } of sample) log(`  ${String(hits).padStart(6)}  ${path}`);
  if (matched > sample.length) log(`  ... and ${matched - sample.length} more`);
  log(confirm ? `== Deleted ${await deleteProbes({ tenantId })}` : "== Nothing deleted. Re-run with --confirm to delete them.");
});
