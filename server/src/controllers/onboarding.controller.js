// controllers/onboarding.controller.js
// Public onboarding form; the link's token is the only credential.

const onboarding = require("../services/platform/platform-onboarding.service");
const { success, systemfailure } = require("../utils/http/response");

exports.getForm = async (req, res) => {
  try {
    return success(res, await onboarding.getPublicForm(req.params.token));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.saveDraft = async (req, res) => {
  try {
    return success(res, await onboarding.saveDraft(req.params.token, req.body), "Progress saved");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.submit = async (req, res) => {
  try {
    return success(res, await onboarding.submit(req.params.token, req.body), "Application submitted");
  } catch (err) {
    return systemfailure(res, err);
  }
};
