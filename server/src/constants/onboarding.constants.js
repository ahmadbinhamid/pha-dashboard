// constants/onboarding.constants.js

const ONBOARDING_STATUS = Object.freeze({
  INVITATION_SENT: "invitation_sent",
  IN_PROGRESS: "in_progress",
  SUBMITTED: "submitted",
  UNDER_REVIEW: "under_review",
  APPROVED: "approved",
  DEALER_CREATED: "dealer_created",
  REJECTED: "rejected",
});

const S = ONBOARDING_STATUS;

// The client may still edit and submit while the form is in these states.
const ONBOARDING_EDITABLE = Object.freeze([S.INVITATION_SENT, S.IN_PROGRESS]);
// Awaiting a super admin: what "pending onboarding" counts.
const ONBOARDING_PENDING = Object.freeze([S.SUBMITTED, S.UNDER_REVIEW, S.APPROVED]);
// Create Dealer only runs on a submitted application.
const ONBOARDING_CREATABLE = ONBOARDING_PENDING;
// A fresh link may be sent until a decision is made.
const ONBOARDING_RESENDABLE = Object.freeze([S.INVITATION_SENT, S.IN_PROGRESS]);
const ONBOARDING_REJECTABLE = Object.freeze([S.INVITATION_SENT, S.IN_PROGRESS, ...ONBOARDING_PENDING]);

const ONBOARDING_LIMITS = Object.freeze({
  REASON_MAX: 500,
  EXTRA_USERS_MAX: 20,
});

// A crashed Create Dealer frees its lock after this; normal runs take seconds.
const DEALER_CREATION_LOCK_MS = 10 * 60 * 1000;

module.exports = {
  ONBOARDING_STATUS,
  ONBOARDING_EDITABLE,
  ONBOARDING_PENDING,
  ONBOARDING_CREATABLE,
  ONBOARDING_RESENDABLE,
  ONBOARDING_REJECTABLE,
  ONBOARDING_LIMITS,
  DEALER_CREATION_LOCK_MS,
};
