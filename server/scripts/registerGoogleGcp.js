// scripts/registerGoogleGcp.js
// Operator registerGcp: binds the shared GCP project to ONE Merchant account.

require("dotenv").config();

const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const config = require("../src/config");
const googleOauthService = require("../src/services/google/google.oauth.service");
const googleDatasourceService = require("../src/services/google/google.datasource.service");

const AUTH_BASE = "https://accounts.google.com/o/oauth2/v2/auth";
const MERCHANT_SCOPE = "https://www.googleapis.com/auth/content";

function parseArgs(argv) {
  const args = { dryRun: false };
  for (const arg of argv) {
    if (arg === "--dry-run") {
      args.dryRun = true;
    } else if (arg.startsWith("--account=")) {
      args.account = arg.slice("--account=".length);
    } else if (arg.startsWith("--email=")) {
      args.email = arg.slice("--email=".length);
    }
  }
  return args;
}

function printUsageAndExit() {
  console.error(
    "Usage: node scripts/registerGoogleGcp.js --account=<merchant center id> --email=<developer email> [--dry-run]",
  );
  process.exit(1);
}

// Built locally: buildConsentUrl's signed state needs feed args unused here.
function buildAdHocConsentUrl() {
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: MERCHANT_SCOPE,
    access_type: "offline",
    prompt: "consent",
  });
  return `${AUTH_BASE}?${params.toString()}`;
}

async function promptForCode() {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    console.log("\nOpen this URL, sign in with a Google account that has access to the target Merchant Center account, and approve access:\n");
    console.log(`  ${buildAdHocConsentUrl()}\n`);
    console.log(
      `You'll land on ${config.google.redirectUri} (this app's normal OAuth callback — it may show an error page ` +
        "since this script's request has no matching tenant `state`; that's expected and harmless here).",
    );
    const answer = await rl.question("Paste the FULL redirected URL, or just the `code=` value from it: ");
    const trimmed = answer.trim();
    try {
      const url = new URL(trimmed);
      const code = url.searchParams.get("code");
      if (code) return code;
    } catch {
      // not a URL - treat the whole answer as the raw code below
    }
    return trimmed;
  } finally {
    rl.close();
  }
}

// Keyword match on Google's raw error; the raw message is always printed too.
function explainKnownRestriction(err) {
  const body = `${err.body || ""} ${err.message || ""}`.toLowerCase();
  if (body.includes("test account") || body.includes("test_account")) {
    return "Google Merchant Center TEST accounts are not eligible for GCP registration — use a real (non-test) account.";
  }
  if (body.includes("verified") && (body.includes("website") || body.includes("website_claimed"))) {
    return "The target Merchant Center account needs a claimed AND verified website before it can be registered — see Merchant Center > Business information > Website.";
  }
  if (body.includes("subaccount") || body.includes("sub-account") || body.includes("advanced account") || body.includes("mca")) {
    return (
      "Registering a subaccount is unsupported while authenticated as its parent/Multi-Client (advanced) account — " +
      "authenticate directly as the subaccount's own Merchant Center account instead."
    );
  }
  if (err.status === 409 || body.includes("already_registered")) {
    return (
      "This GCP project is already registered to a DIFFERENT Merchant Center account — a GCP project can only be " +
      "registered to ONE account at a time (see this script's own module header and channel-architecture.md §9)."
    );
  }
  return null;
}

async function main() {
  const { account, email, dryRun } = parseArgs(process.argv.slice(2));
  if (!account || !email) printUsageAndExit();

  if (!config.google.clientId || !config.google.clientSecret || !config.google.redirectUri) {
    console.error("Google OAuth is not configured — set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI first.");
    process.exit(1);
  }

  console.log(`Target Merchant Center account: ${account}`);
  console.log(`Developer email: ${email}`);
  if (dryRun) console.log("--dry-run: will NOT actually register — will still exchange a token and report current registration status.");

  const code = await promptForCode();
  let accessToken;
  try {
    ({ accessToken } = await googleOauthService.exchangeCodeForTokens(code));
  } catch (err) {
    console.error(`\nFailed to exchange the authorization code for a token: ${err.message}`);
    process.exit(1);
  }
  console.log("\nToken exchange succeeded.");

  if (!dryRun) {
    console.log(`\nRegistering this GCP project as a developer for merchant ${account}...`);
    try {
      const result = await googleDatasourceService.registerGcp(accessToken, account, email);
      console.log("Registered:", JSON.stringify(result));
    } catch (err) {
      console.error(`\nregisterGcp failed: ${err.message}`);
      const explanation = explainKnownRestriction(err);
      if (explanation) console.error(`\n  -> ${explanation}`);
      process.exitCode = 1;
      // Still verify below: a failed register may mean it's already registered.
    }
  } else {
    console.log(`\n[dry-run] Would call registerGcp for account ${account} with developerEmail "${email}" — skipping.`);
  }

  console.log("\nVerifying current registration (accounts.developerRegistration.getAccountForGcpRegistration)...");
  try {
    const registration = await googleDatasourceService.getAccountForGcpRegistration(accessToken);
    const accountId = registration?.name?.split("/")[1] ?? null;
    console.log(`This GCP project is registered to: ${registration?.name ?? "(none)"}${accountId ? ` (account id: ${accountId})` : ""}`);
    console.log(`gcpIds on record: ${JSON.stringify(registration?.gcpIds ?? [])}`);
  } catch (err) {
    // Unregistered is expected here (dry run or failed register); say so plainly.
    console.error(`\nCould not verify current registration: ${err.message}`);
    const explanation = explainKnownRestriction(err);
    if (explanation) console.error(`  -> ${explanation}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("registerGoogleGcp failed:", err);
  process.exit(1);
});
