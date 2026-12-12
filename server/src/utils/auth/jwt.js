// utils/auth/jwt.js

const jwt = require("jsonwebtoken");
const config = require("../../config");

// Pinned so a token can never pick its own algorithm.
const ALGORITHM = "HS256";

function requireSecret() {
  const secret = config.jwt.secret;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

/** `audience` scopes a token (e.g. the platform console) to its own API. */
const signJwt = (payload, options = {}) => {
  const expiresIn = options.expiresIn || config.jwt.expiresIn || "1d";
  const extra = options.audience ? { audience: options.audience } : {};
  return jwt.sign(payload, requireSecret(), { expiresIn, algorithm: ALGORITHM, ...extra });
};

const verifyJwt = (token, options = {}) =>
  jwt.verify(token, requireSecret(), { algorithms: [ALGORITHM], ...options });

module.exports = { signJwt, verifyJwt };
