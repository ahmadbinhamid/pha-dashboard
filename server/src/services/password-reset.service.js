// services/password-reset.service.js
// Issues a reset link; shared by forgot-password and the platform console.

const config = require("../config");
const { saveUser } = require("./user.service");
const { sendPasswordReset } = require("./email/email.service");
const { fullName } = require("../utils/user");
const {
  generateResetToken,
  generateResetTokenExpiry,
  createResetUrl,
  hashResetToken,
} = require("../utils/auth/passwordReset");

/** Stores a hashed token on `user` and emails them the raw link. */
async function issuePasswordReset(user) {
  const resetToken = generateResetToken();
  user.password_reset_token = hashResetToken(resetToken);
  user.password_reset_expiry = generateResetTokenExpiry();
  await saveUser(user);

  await sendPasswordReset({
    to: user.email,
    name: fullName(user),
    resetUrl: createResetUrl(resetToken),
    expiryMinutes: config.passwordReset.expiryMinutes,
  });
}

module.exports = { issuePasswordReset };
