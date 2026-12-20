# Super Admin Portal: architecture and implementation plan

This extends the existing platform console (`pha-admin`, served at
`admin.partsmanager.com.au`) and the platform API (`/api/v1/platform`) rather
than building a second system. Dealers keep their existing dashboard, logins
and data.

## What already existed

| Area | Existing piece | Reused for |
| --- | --- | --- |
| Console auth | Password + emailed one-time code, `aud=platform` JWT, IP allowlist, rate limits | Super admin login and MFA |
| Tenants | `Tenant` model, lifecycle (active / suspended / archived / purge) | Dealers list, status actions |
| Access | `Membership` + per-tenant `Role` with `group.action` permissions, checked on every route | Module gating, roles |
| Invites | Hashed single-use token, expiry, set-password page | Dealer admin and user activation |
| Audit | `PlatformAuditLog`, append-only | Extended, not replaced |

## Design decisions

### 1. Module and integration registry

- New `PlatformModule` collection: `key`, `kind` (`module` / `integration`),
  `name`, `description`, `permission_groups`, `is_active`, `sort_order`.
  Seeded on first read with today's features; super admins add more from the
  console. Onboarding and dealer settings both read this one registry.
- A module owns permission groups from `config/permissions.js`
  (e.g. Inventory Management owns `products`, `categories`, `inventory`, `tags`,
  `locations`). A group no module owns (dashboard, settings, users, roles,
  activity, integrations) is always available.
- `Tenant.modules` / `Tenant.integrations` hold the enabled keys. `null`
  means "everything active", so **every existing tenant keeps working
  unchanged** (no migration needed).
- Enforcement is central: `auth()` computes the tenant's module scope once per
  request and `requestPermissions()` drops permissions of disabled groups.
  Every existing `requirePermission(...)` route is therefore module-gated at
  the API level, and the dashboard nav (driven by `/members/me/access`) hides
  them too. Integrations are gated with `requireIntegration(key)` on their
  connect and listing routes.
- A future module: add its permission group in code, then register the module
  in the console. Onboarding and tenant settings pick it up with no redeploy of
  either form.

### 2. Onboarding

- `OnboardingApplication` collection; statuses: `invitation_sent`,
  `in_progress`, `submitted`, `under_review`, `approved`, `dealer_created`,
  `rejected`. Every change is appended to `status_history`.
- The invite link carries a random 32-byte token; only its SHA-256 is stored.
  Link lifetime comes from System Settings.
- The public form lives in the dashboard app at `/onboarding` (served on
  `onboarding.partsmanager.com.au`), not in the console, so the console can
  stay behind an IP allowlist. Its API is `/api/v1/onboarding/token/:token`
  (rate limited). Drafts save as `in_progress`; submit is accepted once.
- Selections only record requirements. Nothing is activated until a super
  admin creates the dealer with the approved list.
- On submit: super admins are emailed (System Settings recipients, else every
  super admin) and the console shows a pending badge and overview card.

### 3. Create Dealer (idempotent, all-or-nothing)

1. Atomically claim the application (`status` creatable, `tenant_id` null,
   no live `creating_at` lock). A second click gets 409.
2. `Tenant.onboarding_application_id` has a unique index, so a duplicate tenant
   is impossible even if the lock were bypassed.
3. Provision: tenant (unique slug/code), profile from the submission, approved
   modules/integrations, system roles plus role templates, the dealer admin as
   a pending account with an activation link, any extra users.
4. MongoDB runs standalone (no multi-document transactions), so failure runs a
   compensating rollback that deletes everything created for that tenant id,
   then releases the lock.
5. Emails (welcome + activation links) are sent only after success.

### 4. Users and roles

- Predefined roles: `Admin` (Dealer Admin) and `Staff` (Standard Staff) stay
  the protected system roles. Manager, Salesperson, Inventory Manager,
  Warehouse Staff and Accounts are templates (`config/roleTemplates.js`)
  seeded as editable roles for new dealers and addable to existing ones.
- Custom roles use the existing role service, so validation and permission
  rules are identical to the dashboard's own Roles screen.
- No passwords are emailed. Every user gets a single-use activation link
  (existing invite flow); expiry is configurable.

### 5. Impersonation

- `ImpersonationSession` collection: super admin, tenant, reason, start,
  expiry, end, end reason, action count.
- Starting one issues a short-lived token with its own audience
  (`impersonation`) and a session id. The dashboard opens it from the URL
  fragment (never sent to servers or logs) into `sessionStorage`.
- `auth()` accepts that token only while the session is live, the account is
  still an unlocked super admin and the tenant is active. The request runs as
  the super admin with the tenant's Admin permissions (module-masked), so
  `created_by`-style fields record the super admin, never a dealer user.
- Every write (POST/PUT/PATCH/DELETE) made with the token is written to the
  audit log with the session id, method, path, status and a redacted body.
- The dashboard shows a fixed banner with the dealer name and an Exit button.
  Exit, expiry or a console "end session" all close the session.

### 6. Audit log

- `PlatformAuditLog` gains `actor_name`, `target` (type, id, label),
  `before`, `after` and `impersonation_session_id`.
- Immutable: the model refuses updates and deletes, and the API exposes none.
- Filterable by dealer, administrator, action, date range and text.

### 7. Security

- Console routes keep `platformAuth` (platform-audience token + superadmin
  role, re-checked per request), IP allowlist and rate limits; dealer tokens
  are refused there, and console tokens are refused by dealer routes.
- High-impact actions (create dealer, impersonate, status, modules, settings)
  ask for the admin's password again.
- Tenant isolation is unchanged: every tenant query is scoped by the tenant id
  from the authenticated membership or impersonation session, never the client.
- Integration credentials stay per tenant and encrypted where they already are
  (Stripe, SMTP, channel tokens, Mailjet).

## Backend changes

| Layer | Added |
| --- | --- |
| Models | `PlatformModule`, `OnboardingApplication`, `ImpersonationSession`, `PlatformSettings`; fields on `Tenant`, `PlatformAuditLog` |
| Services | `module-registry`, `tenant-provision`, `invite-mail`, `platform/*` (module, onboarding, dealer, member, role, impersonation, settings) |
| Routes | `/platform/*` additions, public `/onboarding`, `/impersonation` |
| Middleware | Impersonation branch in `auth()`, `requireIntegration` |

## Frontend changes

- **Console (`pha-admin`):** Dashboard, Dealers (profile edit, modules,
  integrations, users, roles, impersonate, audit history), Client Onboarding
  (send form, review, create dealer), Modules, Integrations, Users, Roles &
  Permissions, Audit Logs, System Settings.
- **Dashboard (`pha-dashboard`):** public `/onboarding` form, `/impersonate`
  entry point and banner, module-aware navigation and integrations.

## Deployment

| Variable | Purpose |
| --- | --- |
| `ADMIN_CONSOLE_URL` | Console origin, linked from submission emails |
| `ONBOARDING_URL` | Public origin of the onboarding form |
| `PLATFORM_IMPERSONATION_MINUTES` | Default impersonation session length |

- Point `onboarding.partsmanager.com.au` at the dashboard frontend and add it
  to `CORS_ALLOWED_ORIGINS`.
- No data migration: new tenant fields default to `null` (all modules).
