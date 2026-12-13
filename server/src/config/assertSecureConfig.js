// config/assertSecureConfig.js
// Stops a production process from starting with guessable or missing secrets.

const PLACEHOLDER_SECRET = /^change_me/i;
const HEX_KEY = /^[0-9a-f]{64}$/i;
const MIN_SECRET_LENGTH = 32;

/** Every unsafe setting as a readable line; [] when all is well. */
function insecureSettings({ jwt, security, cors }) {
  const problems = [];
  if (!jwt.secret || PLACEHOLDER_SECRET.test(jwt.secret)) problems.push("JWT_SECRET is missing or still the placeholder");
  else if (jwt.secret.length < MIN_SECRET_LENGTH) problems.push(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  if (!HEX_KEY.test(security.encryptionKey ?? "")) problems.push("ENCRYPTION_KEY must be 64 hex characters");
  if (!cors.allowedOrigins.length) problems.push("CORS_ALLOWED_ORIGINS is empty");
  return problems;
}

function assertSecureConfig(config) {
  if (config.env !== "production") return;
  const problems = insecureSettings(config);
  if (problems.length) throw new Error(`Unsafe production configuration: ${problems.join("; ")}`);
}

module.exports = { assertSecureConfig, insecureSettings };
