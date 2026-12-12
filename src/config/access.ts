// Team surface constants, mirroring the server's role names.

import type { InvitationStatus, MembershipStatus } from "@/types/access";
import type { AuthUser } from "@/types/auth";

// The tenant owner role: full access, never editable.
export const ADMIN_ROLE_NAME = "Admin";

// Default role for new teammates; fixed name, editable permissions.
export const STAFF_ROLE_NAME = "Staff";

// jsonerr.code the API sends when the organisation is suspended or archived.
export const TENANT_UNAVAILABLE_CODE = "TENANT_UNAVAILABLE";

// Mirrors the server's activateInvitation rule (NIST minimum).
export const INVITE_PASSWORD_MIN_LENGTH = 8;

// Account-level role (AuthUser.role), not the per-tenant roles managed here.
export const ACCOUNT_ROLE_LABEL: Record<AuthUser["role"], string> = {
  superadmin: "Super Admin",
  admin: "Admin",
  user: "User",
};

type BadgeVariant = "default" | "ok" | "warn" | "danger" | "muted" | "outline";

export const INVITATION_STATUS_BADGE: Record<InvitationStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: "Pending", variant: "warn" },
  accepted: { label: "Accepted", variant: "ok" },
  declined: { label: "Declined", variant: "muted" },
  revoked: { label: "Revoked", variant: "muted" },
};

export const MEMBERSHIP_STATUS_BADGE: Record<MembershipStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: "Active", variant: "ok" },
  suspended: { label: "Suspended", variant: "muted" },
};
