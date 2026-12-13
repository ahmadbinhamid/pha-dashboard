// controllers/user.controller.js
// The signed-in user's own profile; teammates are managed as members.

const {
  getPublicUserById,
  updateUserProfile,
  setTwoFactorEnabled,
  findUserByIdWithPassword,
} = require("../services/user.service");
const { comparePassword } = require("../utils/auth/crypto");
const { success, badRequest, notFound, unauthorized, systemfailure } = require("../utils/http/response");

// GET /user/profile  (self)
exports.getProfile = async (req, res) => {
  try {
    const id = req.user?._id || req.user?.sub;
    if (!id) return unauthorized(res, "Unauthorized");

    const profile = await getPublicUserById(id);
    if (!profile) return unauthorized(res, "Account not found");

    return success(res, profile, "Profile");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateUser = async (req, res) => {
  try {
    const id = req.user?._id || req.user?.sub;
    const { first_name, last_name } = req.body;

    const user = await updateUserProfile(id, { first_name, last_name });

    if (!user) return notFound(res, "User not found");

    return success(res, user, "Profile updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.setTwoFactor = async (req, res) => {
  try {
    const id = req.user?._id || req.user?.sub;
    const { enabled, current_password } = req.body;

    // A stolen session alone must not be able to weaken the account.
    if (!enabled) {
      const account = await findUserByIdWithPassword(id);
      if (!account) return unauthorized(res, "Unauthorized");
      const ok = await comparePassword(current_password, account.password);
      if (!ok) return badRequest(res, "Current password is incorrect");
    }

    const user = await setTwoFactorEnabled(id, enabled);
    if (!user) return notFound(res, "User not found");

    return success(res, user, enabled ? "Two-factor authentication enabled" : "Two-factor authentication disabled");
  } catch (err) {
    return systemfailure(res, err);
  }
};
