// services/ebay/ebay.environment-invariants.test.js
// Static guard: functions taking tenant `settings` must not hardcode prod URLs.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const FILES = [
  path.join(__dirname, "ebay.catalog.service.js"),
  path.join(__dirname, "ebay.api.service.js"),
];

// Exempt: app-level token is always prod (eBay's sandbox taxonomy is broken).
const ALLOWLIST = new Set([
  "getCategorySuggestions", // returns a sandbox sentinel before any prod URL
  "getCategoryTreeId",
  "getDefaultCategoryTreeId",
  "getItemAspectsForCategory",
  "getCatalogToken",
]);

// Literal `false` to any *BaseFor/*BaseUrlFor helper means hardcoded prod.
const HARDCODED_PRODUCTION_CALL_RE = /\b[A-Za-z]*[Bb]ase(?:Url)?For\(\s*false\s*\)/;

// Brace-counts top-level function declarations; no arrow exports exist here.
function extractFunctions(source) {
  const fns = [];
  const declRe = /(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*{/g;
  let match;
  while ((match = declRe.exec(source))) {
    const [full, name, params] = match;
    const bodyStart = match.index + full.length;
    let depth = 1;
    let i = bodyStart;
    while (i < source.length && depth > 0) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}") depth--;
      i++;
    }
    fns.push({ name, params, body: source.slice(bodyStart, i - 1), bodyStart, bodyEnd: i - 1 });
  }
  return fns;
}

// Blank bodies so a local `const res` isn't mistaken for a module constant.
function stripFunctionBodies(source, functions) {
  let result = source;
  for (const fn of functions) {
    result = result.slice(0, fn.bodyStart) + " ".repeat(fn.bodyEnd - fn.bodyStart) + result.slice(fn.bodyEnd);
  }
  return result;
}

// Module-level consts built from a prod call; run on stripped source only.
function findHardcodedProductionConstants(strippedSource) {
  const names = [];
  const constRe = /const\s+(\w+)\s*=\s*[^;]*;/g;
  let match;
  while ((match = constRe.exec(strippedSource))) {
    if (HARDCODED_PRODUCTION_CALL_RE.test(match[0])) names.push(match[1]);
  }
  return names;
}

for (const file of FILES) {
  const basename = path.basename(file);

  test(`${basename}: no tenant-settings function hardcodes a production base URL`, () => {
    const source = fs.readFileSync(file, "utf8");
    const functions = extractFunctions(source);
    const hardcodedConstants = findHardcodedProductionConstants(stripFunctionBodies(source, functions));

    const offenders = [];
    for (const fn of functions) {
      if (ALLOWLIST.has(fn.name)) continue;

      // Convention: per-tenant eBay calls take a positional `settings` param.
      const takesSettings = new RegExp(String.raw`(^|,)\s*settings\b`).test(fn.params);
      if (!takesSettings) continue;

      const usesLiteralProductionCall = HARDCODED_PRODUCTION_CALL_RE.test(fn.body);
      const usesHardcodedConstant = hardcodedConstants.some((c) => new RegExp(String.raw`\b${c}\b`).test(fn.body));

      if (usesLiteralProductionCall || usesHardcodedConstant) {
        offenders.push(fn.name);
      }
    }

    assert.deepEqual(
      offenders,
      [],
      "\n\nRULE: a function that receives a tenant's own (environment-specific) `settings` must build its " +
        "eBay base URL from settings.sandbox (e.g. apiBaseUrlFor(settings.sandbox), or a per-call helper " +
        "like metadataBaseFor(settings.sandbox)) — never from a literal *BaseFor(false)/*BaseUrlFor(false) " +
        "call or a module-level constant built from one. Sending a tenant's own token to the wrong " +
        "environment's host is rejected outright by eBay, and the failure gets swallowed and only surfaces " +
        "much later, far from its real cause (see ebay.catalog.service.js#metadataBaseFor's own comment " +
        "for the exact incident this rule exists to prevent).\n" +
        "If this is a genuine, deliberate exception (an app-level token that's ALSO always production, e.g. " +
        "the taxonomy tree — see getCatalogToken's own comment), add the function's name to ALLOWLIST above " +
        "with the same justification, not just to make this test pass.\n\n" +
        `Offending function(s) in ${basename}: ${offenders.join(", ") || "(none — see assertion diff)"}`,
    );
  });
}
