// utils/auth/crypto.js
// Password hashing and comparison.

const { randomBytes } = require("crypto");
const bcrypt = require("bcryptjs");

const SALT_ROUNDS = 12;

async function hashPassword(plain) {
  if (!plain) return plain;
  return bcrypt.hash(plain, SALT_ROUNDS);
}

function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// Compared against when no account matches, so timing can't reveal one.
let dummyHash = null;
async function burnCompare(plain) {
  dummyHash ??= await hashPassword(randomBytes(16).toString("hex"));
  await comparePassword(plain, dummyHash);
}

module.exports = { hashPassword, comparePassword, burnCompare };
