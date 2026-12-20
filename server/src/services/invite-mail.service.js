// services/invite-mail.service.js
// Emails for team invites, shared by the dashboard and the platform console.

const config = require("../config");
const { getCompanyProfile } = require("./tenant-settings.service");
const emailService = require("./email/email.service");

const clientUrl = (path) => `${config.emailBrand.clientUrl.replace(/\/$/, "")}${path}`;
const setPasswordUrl = (token) => clientUrl(`/set-password?token=${encodeURIComponent(token)}`);
// People who already have an account sign in there to accept.
const joinUrl = (token) => clientUrl(`/invite?token=${encodeURIComponent(token)}`);

const fullName = (user) => (user ? `${user.first_name} ${user.last_name}`.trim() : null);

// Team emails come from the platform; the tenant appears only by name.
async function teamEmailContext(tenantId, inviter) {
  const companyProfile = await getCompanyProfile(tenantId);
  return { organisationName: companyProfile?.company_name || "your team", inviterName: fullName(inviter) };
}

async function deliverSetPassword({ tenantId, email, firstName, token, inviter, expiresInHours = config.invites.expiryHours }) {
  return emailService.sendTeamSetPassword({
    ...(await teamEmailContext(tenantId, inviter)),
    to: email,
    firstName,
    setPasswordUrl: setPasswordUrl(token),
    expiresInHours,
  });
}

async function deliverJoinInvite({ tenantId, invitation, token, inviter }) {
  return emailService.sendTeamInvite({
    ...(await teamEmailContext(tenantId, inviter)),
    to: invitation.email,
    roleName: invitation.role_id?.name || null,
    inviteUrl: joinUrl(token),
    expiresAt: invitation.expires_at,
  });
}

/** The right email for an inviteUser/inviteDealerAdmin result. */
async function deliverInvite(result, { tenantId, firstName, inviter, expiresInHours }) {
  const { invitation, token } = result;
  if (result.mode === "existing") return deliverJoinInvite({ tenantId, invitation, token, inviter });
  return deliverSetPassword({ tenantId, email: invitation.email, firstName, token, inviter, expiresInHours });
}

/** The right email for a resendInvite result. */
async function deliverResend({ invitation, token, pendingUser }, { tenantId, inviter, expiresInHours }) {
  if (!pendingUser) return deliverJoinInvite({ tenantId, invitation, token, inviter });
  return deliverSetPassword({ tenantId, email: invitation.email, firstName: pendingUser.first_name, token, inviter, expiresInHours });
}

/** A new dealer's owner: welcome plus their activation (or join) link. */
async function deliverDealerWelcome(result, { dealerName, firstName, expiresInHours, modules }) {
  const { invitation, token } = result;
  return emailService.sendDealerWelcome({
    to: invitation.email,
    firstName,
    dealerName,
    actionUrl: result.mode === "existing" ? joinUrl(token) : setPasswordUrl(token),
    hasAccount: result.mode === "existing",
    expiresInHours,
    modules,
  });
}

module.exports = { deliverSetPassword, deliverJoinInvite, deliverInvite, deliverResend, deliverDealerWelcome };
