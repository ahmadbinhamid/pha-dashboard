// scripts/seedSuperAdmin.js
// First-run seed: default tenant, superadmin, locations and categories.

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const { USER_ROLE, USER_STATUS } = require("../src/constants/user.constants");
const { SYSTEM_ROLE } = require("../src/constants/access.constants");
const { seedSystemRoles } = require("../src/services/role.service");
const { addMember } = require("../src/services/membership.service");
const { findUserByEmail, createUser, saveUser, syncUserIndexes } = require("../src/services/user.service");
const { ensureTenant, ensureLocations, ensureCategories } = require("../src/services/seed.service");

// Every model is tenant-scoped, so the superadmin gets a default tenant.
const DEFAULT_TENANT = { name: "Parts Hub Australia", slug: "parts-hub-australia", code: "PHA" };

const LOCATIONS = [
  { name: "Main Warehouse", address: "12 Industrial Ave, Sydney NSW 2000" },
  { name: "Showroom", address: "45 High Street, Melbourne VIC 3000" },
  { name: "Storage Unit B", address: "7 Depot Road, Brisbane QLD 4000" },
];

const CATEGORIES = [
  { name: "Engine Parts", slug: "engine-parts" },
  { name: "Brakes & Rotors", slug: "brakes-rotors" },
  { name: "Suspension", slug: "suspension" },
  { name: "Electrical", slug: "electrical" },
  { name: "Body & Exterior", slug: "body-exterior" },
  { name: "Filters & Fluids", slug: "filters-fluids" },
  { name: "Transmission", slug: "transmission" },
  { name: "Exhaust", slug: "exhaust" },
];

/** Creates the superadmin, or reactivates one left inactive. */
async function ensureSuperAdmin(tenantId) {
  const email = process.env.SUPERADMIN_EMAIL || "superadmin@xyz.com";
  const password = process.env.SUPERADMIN_PASSWORD || "dewdrops123";
  const user = await findUserByEmail(email, tenantId);
  if (!user) {
    console.log(`SuperAdmin created: ${email}`);
    return createUser({
      tenant_id: tenantId,
      first_name: "Super",
      last_name: "Admin",
      email,
      password,
      role: USER_ROLE.SUPERADMIN,
      phone: process.env.SUPERADMIN_PHONE || null,
      status: USER_STATUS.ACTIVE,
      verified_at: new Date(),
    });
  }
  if (user.status === USER_STATUS.ACTIVE) {
    console.log(`SuperAdmin already exists: ${email}`);
    return user;
  }
  user.status = USER_STATUS.ACTIVE;
  user.verified_at = user.verified_at ?? new Date();
  console.log(`SuperAdmin status updated to "${USER_STATUS.ACTIVE}": ${email}`);
  return saveUser(user);
}

// `names` maps the seed key (e.g. a category slug) back to its display name.
function logSeeded(label, { created, existing }, names = {}) {
  for (const key of created) console.log(`${label} created: ${names[key] ?? key}`);
  for (const key of existing) console.log(`${label} already exists: ${names[key] ?? key}`);
}

// NOTE: the IIFE never rejects; failures exit via the catch below.
void (async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await syncUserIndexes();

    const { tenant, created } = await ensureTenant(DEFAULT_TENANT);
    console.log(`Tenant ${created ? "created" : "already exists"}: ${tenant.name}`);

    const user = await ensureSuperAdmin(tenant._id);
    // Membership, not User.tenant_id, grants dashboard access.
    const roles = await seedSystemRoles(tenant._id);
    await addMember({ tenantId: tenant._id, userId: user._id, roleId: roles[SYSTEM_ROLE.ADMIN]._id });
    console.log(`SuperAdmin is Admin of: ${tenant.name}`);

    logSeeded("Location", await ensureLocations(tenant._id, LOCATIONS));
    const categoryNames = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.name]));
    logSeeded("Category", await ensureCategories(tenant._id, CATEGORIES), categoryNames);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();
