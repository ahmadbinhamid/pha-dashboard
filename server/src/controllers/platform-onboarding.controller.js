// controllers/platform-onboarding.controller.js

const onboarding = require("../services/platform/platform-onboarding.service");
const { success, created, systemfailure } = require("../utils/http/response");
const { actorOf, pageOf, paged } = require("../utils/platformRequest");

exports.list = async (req, res) => {
  try {
    const page = pageOf(req.query);
    const result = await onboarding.listApplications({ status: req.query.status, search: req.query.search, ...page });
    return success(res, paged(result, page));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.counts = async (req, res) => {
  try {
    return success(res, await onboarding.countByStatus());
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.detail = async (req, res) => {
  try {
    return success(res, await onboarding.getApplication(req.params.id));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.invite = async (req, res) => {
  try {
    return created(res, await onboarding.inviteClient(req.body, actorOf(req)), "Onboarding form sent");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.resend = async (req, res) => {
  try {
    return success(res, await onboarding.resendInvite(req.params.id, actorOf(req)), "A new link was sent; the old one no longer works");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.review = async (req, res) => {
  try {
    return success(res, await onboarding.markUnderReview(req.params.id, actorOf(req)), "Marked as under review");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.approve = async (req, res) => {
  try {
    return success(res, await onboarding.approve(req.params.id, req.body, actorOf(req)), "Application approved");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.reject = async (req, res) => {
  try {
    return success(res, await onboarding.reject(req.params.id, req.body, actorOf(req)), "Application rejected");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.createDealer = async (req, res) => {
  try {
    const application = await onboarding.createDealer(req.params.id, req.body, actorOf(req));
    return created(res, application, "Dealer created and welcome email sent");
  } catch (err) {
    return systemfailure(res, err);
  }
};
