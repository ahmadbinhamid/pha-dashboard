// middlewares/tenant.js
// Guest tenant context: from X-Tenant-Slug/tenant_slug, else the order's own.

const { badRequest, notFound } = require("../utils/http/response");
const mongoose = require("mongoose");
const { findActiveTenantBySlug, findActiveTenantById } = require("../services/tenant.service");
const { getOrderTenantId } = require("../services/order.service");

function extractTenantSlug(req) {
  const header = req.header("X-Tenant-Slug");
  if (header) return header.trim().toLowerCase();
  if (req.body?.tenant_slug) return String(req.body.tenant_slug).trim().toLowerCase();
  if (req.query?.tenant_slug) return String(req.query.tenant_slug).trim().toLowerCase();
  return null;
}

// The id alone grants no access; guest_access_token is checked downstream.
function extractOrderId(req) {
  const candidate = req.params?.id || req.body?.order_id;
  return candidate && mongoose.Types.ObjectId.isValid(candidate) ? candidate : null;
}

async function resolveTenantFromOrderId(orderId) {
  const tenantId = await getOrderTenantId(orderId);
  return tenantId ? findActiveTenantById(tenantId) : null;
}

// NOTE: a session that isn't a member here is a guest, never staff.
function setGuestTenant(req, tenant) {
  req.user = undefined;
  req.membership = undefined;
  req.tenant = tenant;
  req.tenantId = tenant._id;
}

// After auth() on staff+guest routes; a no-op once auth() set a tenant.
const resolveGuestTenant = () => async (req, res, next) => {
  try {
    if (req.tenant) return next();

    const slug = extractTenantSlug(req);
    if (slug) {
      const tenant = await findActiveTenantBySlug(slug);
      if (!tenant) return notFound(res, "Tenant not found");
      setGuestTenant(req, tenant);
      return next();
    }

    const orderId = extractOrderId(req);
    if (orderId) {
      const tenant = await resolveTenantFromOrderId(orderId);
      if (!tenant) return notFound(res, "Order not found");
      setGuestTenant(req, tenant);
      return next();
    }

    return badRequest(res, "Missing tenant identifier (X-Tenant-Slug header or a valid order id)");
  } catch (err) {
    return next(err);
  }
};

module.exports = { resolveGuestTenant };
