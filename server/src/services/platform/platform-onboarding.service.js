// services/platform/platform-onboarding.service.js
// Onboarding: invite a client, take their form, review it, create the dealer.

const crypto = require("node:crypto");
const config = require("../../config");
const OnboardingApplication = require("../../models/OnboardingApplication");
const Tenant = require("../../models/Tenant");
const registry = require("../module-registry.service");
const userService = require("../user.service");
const { hashToken } = require("../invite.service");
const { provisionDealer, rollbackTenant } = require("../tenant-provision.service");
const { deliverDealerWelcome, deliverInvite } = require("../invite-mail.service");
const emailService = require("../email/email.service");
const { recordAudit } = require("./platform-audit.service");
const { getSettings } = require("./platform-settings.service");
const { logger } = require("../../loaders/logging");
const { httpError } = require("../../utils/http/httpError");
const { escapeRegex } = require("../../utils/regex");
const { MODULE_KIND } = require("../../constants/module.constants");
const { PLATFORM_AUDIT_ACTION, AUDIT_TARGET } = require("../../constants/platform.constants");
const {
  ONBOARDING_STATUS: S,
  ONBOARDING_EDITABLE,
  ONBOARDING_PENDING,
  ONBOARDING_CREATABLE,
  ONBOARDING_RESENDABLE,
  ONBOARDING_REJECTABLE,
  DEALER_CREATION_LOCK_MS,
} = require("../../constants/onboarding.constants");

const TOKEN_BYTES = 32;
const DAY_MS = 24 * 60 * 60 * 1000;
const LINK_EXPIRED = "This onboarding link has expired. Ask the Parts Manager team for a new one.";

const LIST_SELECT = "contact_name email status business.business_name business.employee_count submitted_at tenant_id created_at updated_at";

const targetOf = (app) => ({
  type: AUDIT_TARGET.ONBOARDING,
  id: String(app._id),
  label: app.business?.business_name || app.contact_name,
});
const formUrl = (token) => `${config.platform.onboardingUrl.replace(/\/$/, "")}/onboarding?token=${encodeURIComponent(token)}`;
const reviewUrl = (id) => `${config.platform.consoleUrl.replace(/\/$/, "")}/onboarding/${id}`;
const historyEntry = (status, by = null, note = null) => ({ status, at: new Date(), by, note });

async function findOr404(id, select) {
  const app = await OnboardingApplication.findById(id).select(select).lean();
  if (!app) throw httpError("Application not found", 404);
  return app;
}

/** Guarded status move; refused (409) unless it is currently in `from`. */
async function transition(id, from, to, { by = null, note = null, set = {} } = {}) {
  const app = await OnboardingApplication.findOneAndUpdate(
    { _id: id, status: { $in: from } },
    { $set: { ...set, status: to }, $push: { status_history: historyEntry(to, by, note) } },
    { returnDocument: "after" },
  ).lean();
  if (app) return app;
  const current = await findOr404(id, "status");
  throw httpError(`This application is ${current.status.replace(/_/g, " ")}`, 409);
}

/** A fresh single-use link; returns the plaintext token to email. */
async function issueLink() {
  const { onboarding_link_days: days } = await getSettings();
  const token = crypto.randomBytes(TOKEN_BYTES).toString("hex");
  return { token, fields: { token_hash: hashToken(token), expires_at: new Date(Date.now() + days * DAY_MS), sent_at: new Date() } };
}

async function emailLink(app, token) {
  await emailService.sendOnboardingInvite({ to: app.email, contactName: app.contact_name, formUrl: formUrl(token), expiresAt: app.expires_at });
}

/** Keys not in the registry are refused rather than silently dropped. */
async function assertKnownKeys(modules = [], integrations = []) {
  const [badModules, badIntegrations] = await Promise.all([
    registry.unknownKeys(modules, MODULE_KIND.MODULE),
    registry.unknownKeys(integrations, MODULE_KIND.INTEGRATION),
  ]);
  const bad = [...badModules, ...badIntegrations];
  if (bad.length) throw httpError(`Unknown module or integration: ${bad.join(", ")}`, 422);
}

// ── Console ──

async function inviteClient({ contact_name, email }, actor) {
  const { token, fields } = await issueLink();
  const app = await OnboardingApplication.create({
    contact_name,
    email,
    ...fields,
    sent_count: 1,
    invited_by: actor.user._id,
    business: { contact_name, email },
    status_history: [historyEntry(S.INVITATION_SENT, actor.user._id)],
  });
  await emailLink(app, token);
  await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.ONBOARDING_INVITE, target: targetOf(app), after: { contact_name, email } });
  return getApplication(app._id);
}

/** New link, old one dies; only before the client has submitted. */
async function resendInvite(id, actor) {
  const { token, fields } = await issueLink();
  const app = await OnboardingApplication.findOneAndUpdate(
    { _id: id, status: { $in: ONBOARDING_RESENDABLE } },
    { $set: fields, $inc: { sent_count: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!app) {
    const current = await findOr404(id, "status");
    throw httpError(`A ${current.status.replace(/_/g, " ")} application can't be resent`, 409);
  }
  await emailLink(app, token);
  await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.ONBOARDING_RESEND, target: targetOf(app) });
  return getApplication(id);
}

function listFilter({ status, search }) {
  const filter = {};
  if (status === "pending") filter.status = { $in: ONBOARDING_PENDING };
  else if (status) filter.status = status;
  if (search?.trim()) {
    const re = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = ["contact_name", "email", "business.business_name"].map((f) => ({ [f]: re }));
  }
  return filter;
}

async function listApplications({ status, search, skip, limit }) {
  const filter = listFilter({ status, search });
  const [items, total] = await Promise.all([
    OnboardingApplication.find(filter).select(LIST_SELECT).sort({ updated_at: -1 }).skip(skip).limit(limit).lean(),
    OnboardingApplication.countDocuments(filter),
  ]);
  return { items, total };
}

/** Per-status counts plus `pending`, for the nav badge and overview. */
async function countByStatus() {
  const rows = await OnboardingApplication.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
  const counts = Object.fromEntries(Object.values(S).map((s) => [s, 0]));
  for (const row of rows) counts[row._id] = row.count;
  return { ...counts, pending: ONBOARDING_PENDING.reduce((sum, s) => sum + counts[s], 0) };
}

async function getApplication(id) {
  const app = await OnboardingApplication.findById(id)
    .populate("invited_by", "first_name last_name email")
    .populate("reviewed_by", "first_name last_name email")
    .populate("dealer_created_by", "first_name last_name email")
    .populate("tenant_id", "name code status")
    .lean();
  if (!app) throw httpError("Application not found", 404);
  return { ...app, is_link_expired: Boolean(app.expires_at && app.expires_at < new Date()) };
}

async function markUnderReview(id, actor) {
  const app = await transition(id, [S.SUBMITTED], S.UNDER_REVIEW, {
    by: actor.user._id,
    set: { reviewed_by: actor.user._id, reviewed_at: new Date() },
  });
  await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.ONBOARDING_REVIEW, target: targetOf(app) });
  return getApplication(id);
}

async function approve(id, { modules, integrations, admin_notes }, actor) {
  await assertKnownKeys(modules, integrations);
  const before = await findOr404(id, "approved_modules approved_integrations");
  const app = await transition(id, [S.SUBMITTED, S.UNDER_REVIEW, S.APPROVED], S.APPROVED, {
    by: actor.user._id,
    set: {
      approved_modules: modules,
      approved_integrations: integrations,
      reviewed_by: actor.user._id,
      reviewed_at: new Date(),
      ...(admin_notes !== undefined ? { admin_notes } : {}),
    },
  });
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.ONBOARDING_APPROVE,
    target: targetOf(app),
    before: { modules: before.approved_modules, integrations: before.approved_integrations },
    after: { modules, integrations },
  });
  return getApplication(id);
}

async function reject(id, { reason }, actor) {
  const app = await transition(id, ONBOARDING_REJECTABLE, S.REJECTED, {
    by: actor.user._id,
    note: reason,
    // The link dies with the application.
    set: { rejection_reason: reason, reviewed_by: actor.user._id, reviewed_at: new Date(), token_hash: null },
  });
  await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.ONBOARDING_REJECT, target: targetOf(app), reason });
  return getApplication(id);
}

// ── Create Dealer ──

/** Atomic claim; a second click, or a finished run, gets a 409. */
async function claimForCreation(id) {
  const staleBefore = new Date(Date.now() - DEALER_CREATION_LOCK_MS);
  const app = await OnboardingApplication.findOneAndUpdate(
    {
      _id: id,
      status: { $in: ONBOARDING_CREATABLE },
      tenant_id: null,
      $or: [{ creating_at: null }, { creating_at: { $lt: staleBefore } }],
    },
    { $set: { creating_at: new Date() } },
    { returnDocument: "after" },
  ).lean();
  if (app) return app;

  const current = await findOr404(id, "status tenant_id creating_at");
  if (current.tenant_id) throw httpError("A dealer has already been created from this application", 409);
  if (current.creating_at) throw httpError("This dealer is already being created", 409);
  throw httpError(`A ${current.status.replace(/_/g, " ")} application can't become a dealer`, 409);
}

function releaseClaim(id) {
  return OnboardingApplication.updateOne({ _id: id, tenant_id: null }, { $set: { creating_at: null } });
}

function dealerProfile({ business, contact_name, email }) {
  return {
    company_name: business.business_name,
    email: business.email || email,
    phone: business.phone,
    primary_contact_name: business.contact_name || contact_name,
    business_address: business.address,
    employee_count: business.employee_count,
    business_notes: business.notes,
  };
}

async function finishCreation(id, { tenant, owner, team }, { modules, integrations }, actor) {
  const provisioned = [owner, ...team].map((r) => ({
    user_id: r.user?._id ?? null,
    email: r.invitation.email,
    role_name: r.invitation.role_id?.name ?? null,
  }));
  return transition(id, ONBOARDING_CREATABLE, S.DEALER_CREATED, {
    by: actor.user._id,
    set: {
      tenant_id: tenant._id,
      dealer_created_at: new Date(),
      dealer_created_by: actor.user._id,
      approved_modules: modules,
      approved_integrations: integrations,
      provisioned_users: provisioned,
      creating_at: null,
      token_hash: null,
    },
  });
}

// Emails go out only once the dealer exists; a failed send is logged.
async function sendDealerEmails({ tenant, owner, team }, { moduleNames, expiresInHours }) {
  try {
    await deliverDealerWelcome(owner, { dealerName: tenant.name, firstName: owner.firstName, expiresInHours, modules: moduleNames });
    for (const member of team) {
      await deliverInvite(member, { tenantId: tenant._id, firstName: member.firstName, inviter: null, expiresInHours });
    }
  } catch (err) {
    logger.error(`[onboarding] dealer ${tenant._id} created but an email failed: ${err.message}`);
  }
}

/** One click: provisions the dealer from the stored submission. */
async function createDealer(id, { modules, integrations, users = [] }, actor) {
  const app = await claimForCreation(id);
  // The unique index guards duplicates; this repairs a half-finished run.
  const existing = await Tenant.findOne({ onboarding_application_id: app._id }).select("_id").lean();
  if (existing) {
    await OnboardingApplication.updateOne({ _id: id }, { $set: { tenant_id: existing._id, creating_at: null } });
    throw httpError("A dealer has already been created from this application", 409);
  }

  const grant = {
    modules: modules ?? app.approved_modules ?? app.requested_modules,
    integrations: integrations ?? app.approved_integrations ?? app.requested_integrations,
  };
  const { activation_link_hours: expiresInHours } = await getSettings();
  let result;
  try {
    await assertKnownKeys(grant.modules, grant.integrations);
    result = await provisionDealer({
      profile: dealerProfile(app),
      ...grant,
      onboardingApplicationId: app._id,
      admin: { name: app.business.contact_name || app.contact_name, email: app.business.email || app.email },
      users,
      invitedBy: actor.user._id,
      expiryHours: expiresInHours,
    });
  } catch (err) {
    await releaseClaim(id);
    throw err;
  }

  try {
    await finishCreation(id, result, grant, actor);
  } catch (err) {
    // E.g. rejected meanwhile: the dealer must not outlive its application.
    await rollbackTenant(result.tenant._id);
    await releaseClaim(id);
    throw err;
  }

  const rows = await registry.getRegistry();
  const moduleNames = rows.filter((r) => grant.modules.includes(r.key)).map((r) => r.name);
  await sendDealerEmails(result, { moduleNames, expiresInHours });

  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.DEALER_CREATE,
    tenant: result.tenant,
    target: targetOf(app),
    after: {
      tenant_id: String(result.tenant._id),
      code: result.tenant.code,
      ...grant,
      admin_email: result.owner.invitation.email,
      users: result.team.map((m) => m.invitation.email),
    },
  });
  return getApplication(id);
}

// ── Public form ──

async function findByToken(token) {
  if (!token) return null;
  return OnboardingApplication.findOne({ token_hash: hashToken(token) }).lean();
}

/** The application a link names; editable ones must still be in date. */
async function findForToken(token) {
  const app = await findByToken(token);
  if (!app) throw httpError("This onboarding link isn't valid.", 404);
  const editable = ONBOARDING_EDITABLE.includes(app.status);
  if (editable && app.expires_at && app.expires_at < new Date()) throw httpError(LINK_EXPIRED, 410);
  return { app, editable };
}

function publicView(app, editable, selectable) {
  return {
    status: app.status,
    editable,
    contact_name: app.contact_name,
    email: app.email,
    business: app.business,
    requested_modules: app.requested_modules,
    requested_integrations: app.requested_integrations,
    submitted_at: app.submitted_at,
    expires_at: app.expires_at,
    ...selectable,
  };
}

async function getPublicForm(token) {
  const { app, editable } = await findForToken(token);
  if (!app.first_opened_at) {
    await OnboardingApplication.updateOne({ _id: app._id, first_opened_at: null }, { $set: { first_opened_at: new Date() } });
  }
  return publicView(app, editable, await registry.listSelectableRegistry());
}

function formFields({ business, requested_modules, requested_integrations }) {
  const set = {};
  if (business) for (const [k, v] of Object.entries(business)) set[`business.${k}`] = v;
  if (requested_modules) set.requested_modules = requested_modules;
  if (requested_integrations) set.requested_integrations = requested_integrations;
  return set;
}

/** Saves progress; the first save moves it to "in progress". */
async function saveDraft(token, form) {
  const { app } = await findForToken(token);
  await assertKnownKeys(form.requested_modules, form.requested_integrations);
  const set = formFields(form);
  const firstSave = app.status === S.INVITATION_SENT;
  const updated = await OnboardingApplication.findOneAndUpdate(
    { _id: app._id, status: { $in: ONBOARDING_EDITABLE } },
    firstSave
      ? { $set: { ...set, status: S.IN_PROGRESS }, $push: { status_history: historyEntry(S.IN_PROGRESS) } }
      : { $set: set },
    { returnDocument: "after" },
  ).lean();
  if (!updated) throw httpError("This application has already been submitted.", 409);
  return publicView(updated, true, await registry.listSelectableRegistry());
}

async function notifySubmitted(app) {
  try {
    const { notify_emails: configured } = await getSettings();
    const to = configured.length ? configured : await userService.listSuperadminEmails();
    if (!to.length) return;
    await emailService.sendOnboardingSubmitted({
      to: to.join(", "),
      businessName: app.business.business_name,
      contactName: app.business.contact_name,
      contactEmail: app.business.email,
      reviewUrl: reviewUrl(app._id),
    });
  } catch (err) {
    logger.error(`[onboarding] submission alert for ${app._id} failed: ${err.message}`);
  }
}

/** Final submit: accepted once; nothing is activated by it. */
async function submit(token, form) {
  const { app } = await findForToken(token);
  await assertKnownKeys(form.requested_modules, form.requested_integrations);
  const updated = await OnboardingApplication.findOneAndUpdate(
    { _id: app._id, status: { $in: ONBOARDING_EDITABLE } },
    {
      $set: { ...formFields(form), status: S.SUBMITTED, submitted_at: new Date() },
      $push: { status_history: historyEntry(S.SUBMITTED) },
    },
    { returnDocument: "after" },
  ).lean();
  if (!updated) throw httpError("This application has already been submitted.", 409);
  await notifySubmitted(updated);
  return publicView(updated, false, await registry.listSelectableRegistry());
}

module.exports = {
  inviteClient,
  resendInvite,
  listApplications,
  countByStatus,
  getApplication,
  markUnderReview,
  approve,
  reject,
  createDealer,
  getPublicForm,
  saveDraft,
  submit,
};
