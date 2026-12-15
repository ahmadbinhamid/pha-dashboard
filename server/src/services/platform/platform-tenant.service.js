// services/platform/platform-tenant.service.js
// Cross-tenant reads and lifecycle changes for the platform console.

const { Types } = require("mongoose");
const config = require("../../config");
const Tenant = require("../../models/Tenant");
const User = require("../../models/User");
const Membership = require("../../models/Membership");
const Product = require("../../models/Product");
const Order = require("../../models/Order");
const Customer = require("../../models/Customer");
const tenantService = require("../tenant.service");
const membershipService = require("../membership.service");
const orderService = require("../order.service");
const productService = require("../product.service");
const customerService = require("../customer.service");
const domainService = require("../domain.service");
const { listConnections } = require("../marketplace/channel-connection.service");
const { recordAudit } = require("./platform-audit.service");
const platformQueue = require("../../queues/platform.queue");
const { httpError } = require("../../utils/http/httpError");
const { escapeRegex } = require("../../utils/regex");
const { excludeAbandonedCheckouts } = require("../../utils/orderVisibility");
const { TENANT_STATUS } = require("../../constants/tenant.constants");
const { USER_ROLE } = require("../../constants/user.constants");
const { MEMBERSHIP_STATUS } = require("../../constants/access.constants");
const { ORDER_STATUS } = require("../../constants/order.constants");
const { PLATFORM_AUDIT_ACTION, PLATFORM_TENANT_DATA } = require("../../constants/platform.constants");

const LIST_SELECT =
  "name slug code company_name email phone logo_url status status_reason status_changed_at delete_after created_at";
// Profile and integration states only; stripe/smtp secrets are select:false.
const DETAIL_SELECT = `${LIST_SELECT} abn order_number_prefix invoice_number_prefix payment_domain_mode \
stripe_connection_status stripe_connected_at stripe_last_error smtp_connection_status smtp_connected_at \
smtp_last_error smtp_host smtp_from_email`;

const DAY_MS = 24 * 60 * 60 * 1000;

const TRANSITIONS = Object.freeze({
  suspend: { from: [TENANT_STATUS.ACTIVE], to: TENANT_STATUS.SUSPENDED, action: PLATFORM_AUDIT_ACTION.TENANT_SUSPEND },
  reactivate: { from: [TENANT_STATUS.SUSPENDED], to: TENANT_STATUS.ACTIVE, action: PLATFORM_AUDIT_ACTION.TENANT_REACTIVATE },
  archive: {
    from: [TENANT_STATUS.ACTIVE, TENANT_STATUS.SUSPENDED],
    to: TENANT_STATUS.ARCHIVED,
    action: PLATFORM_AUDIT_ACTION.TENANT_ARCHIVE,
  },
  restore: { from: [TENANT_STATUS.ARCHIVED], to: TENANT_STATUS.ACTIVE, action: PLATFORM_AUDIT_ACTION.TENANT_RESTORE },
});

const toObjectId = (id) => new Types.ObjectId(String(id));
const countsById = (rows) => new Map(rows.map((r) => [String(r._id), r]));

/** Members, products and order totals for a page of tenants: 3 queries. */
async function statsByTenant(ids) {
  const match = { tenant_id: { $in: ids } };
  const [members, products, orders] = await Promise.all([
    Membership.aggregate([
      { $match: { ...match, status: MEMBERSHIP_STATUS.ACTIVE } },
      { $group: { _id: "$tenant_id", count: { $sum: 1 } } },
    ]),
    Product.aggregate([{ $match: match }, { $group: { _id: "$tenant_id", count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { ...match, ...excludeAbandonedCheckouts() } },
      {
        $group: {
          _id: "$tenant_id",
          count: { $sum: 1 },
          revenue_cents: { $sum: { $cond: [{ $ne: ["$status", ORDER_STATUS.CANCELLED] }, "$total", 0] } },
          last_order_at: { $max: "$created_at" },
        },
      },
    ]),
  ]);
  const [m, p, o] = [countsById(members), countsById(products), countsById(orders)];
  return (id) => {
    const key = String(id);
    return {
      members: m.get(key)?.count ?? 0,
      products: p.get(key)?.count ?? 0,
      orders: o.get(key)?.count ?? 0,
      revenue_cents: o.get(key)?.revenue_cents ?? 0,
      last_order_at: o.get(key)?.last_order_at ?? null,
    };
  };
}

function tenantFilter({ search, status }) {
  const filter = {};
  if (status) filter.status = status;
  if (search?.trim()) {
    const re = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = ["name", "slug", "code", "company_name", "email"].map((field) => ({ [field]: re }));
  }
  return filter;
}

async function listTenants({ search, status, skip, limit }) {
  const filter = tenantFilter({ search, status });
  const [tenants, total] = await Promise.all([
    Tenant.find(filter).select(LIST_SELECT).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
    Tenant.countDocuments(filter),
  ]);
  const statsFor = await statsByTenant(tenants.map((t) => t._id));
  return { items: tenants.map((t) => ({ ...t, stats: statsFor(t._id) })), total };
}

// Archiving the tenant a superadmin account lives in would delete that account.
async function hostsSuperadmin(tenantId) {
  const admins = await User.find({ role: USER_ROLE.SUPERADMIN }).select("_id tenant_id").lean();
  if (admins.some((a) => String(a.tenant_id) === String(tenantId))) return true;
  return Boolean(await Membership.exists({ tenant_id: tenantId, user_id: { $in: admins.map((a) => a._id) } }));
}

async function findTenantOr404(id, select = LIST_SELECT) {
  const tenant = await Tenant.findById(id).select(select).lean();
  if (!tenant) throw httpError("Tenant not found", 404);
  return tenant;
}

async function getTenantDetail(id) {
  const tenant = await findTenantOr404(id, DETAIL_SELECT);
  const [statsFor, customers, channels, domains, isProtected] = await Promise.all([
    statsByTenant([tenant._id]),
    Customer.countDocuments({ tenant_id: tenant._id }),
    listConnections(tenant._id),
    domainService.listDomains(tenant._id),
    hostsSuperadmin(tenant._id),
  ]);
  return {
    ...tenant,
    stats: { ...statsFor(tenant._id), customers },
    channels,
    domains: domains.map((d) => ({ _id: d._id, hostname: d.hostname, status: d.status, is_default: d.is_default })),
    is_protected: isProtected,
  };
}

async function createTenant(payload, actor) {
  const { tenant, user } = await tenantService.registerTenantWithAdmin(payload);
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.TENANT_CREATE,
    tenant,
    targetUserId: user._id,
    meta: { admin_email: user.email },
  });
  return findTenantOr404(tenant._id);
}

/** Guarded status move: `from` is checked in the same atomic update. */
async function changeTenantStatus(id, transition, { reason = null } = {}, actor) {
  const step = TRANSITIONS[transition];
  if (!step) throw httpError("Unknown action", 400);
  if (step.to === TENANT_STATUS.ARCHIVED && (await hostsSuperadmin(id))) {
    throw httpError("This tenant holds a platform super admin account and can't be archived", 409);
  }

  const now = new Date();
  const update = {
    status: step.to,
    status_reason: step.to === TENANT_STATUS.ACTIVE ? null : reason,
    status_changed_at: now,
    status_changed_by: actor.user._id,
    delete_after: step.to === TENANT_STATUS.ARCHIVED ? new Date(now.getTime() + config.platform.archiveGraceDays * DAY_MS) : null,
  };
  const tenant = await Tenant.findOneAndUpdate({ _id: id, status: { $in: step.from } }, { $set: update }, { returnDocument: "after" })
    .select(LIST_SELECT)
    .lean();
  if (!tenant) {
    const current = await findTenantOr404(id, "status");
    throw httpError(`This tenant is already ${current.status}`, 409);
  }

  tenantService.clearTenantStatusCache();
  await recordAudit({ actor, action: step.action, tenant, reason });
  return tenant;
}

/** Queues the purge; the code must be typed back exactly to confirm. */
async function requestPurge(id, { confirm_code }, actor) {
  const tenant = await findTenantOr404(id);
  if (tenant.status !== TENANT_STATUS.ARCHIVED) throw httpError("Archive the tenant before deleting it", 409);
  if (String(confirm_code).trim().toUpperCase() !== tenant.code) {
    throw httpError("The tenant code doesn't match", 400);
  }
  if (await hostsSuperadmin(id)) throw httpError("This tenant holds a platform super admin account", 409);

  await platformQueue.enqueuePurgeTenant({
    tenantId: String(tenant._id),
    actorId: actor.user?._id ? String(actor.user._id) : null,
    actorEmail: actor.user?.email ?? null,
    ip: actor.ip ?? null,
  });
  return tenant;
}

function productFilter(tenantId, search) {
  const filter = { tenant_id: toObjectId(tenantId) };
  if (search?.trim()) {
    const re = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ title: re }, { sku: re }, { mpn: re }];
  }
  return filter;
}

const DATA_READERS = Object.freeze({
  [PLATFORM_TENANT_DATA.MEMBERS]: async (id) => {
    const items = await membershipService.listMembers(id);
    return { items, total: items.length };
  },
  [PLATFORM_TENANT_DATA.ORDERS]: (id, q) =>
    orderService.listOrders({ page: q.page, limit: q.limit, skip: q.skip, search: q.search }, id),
  [PLATFORM_TENANT_DATA.PRODUCTS]: (id, q) =>
    productService.getProducts(productFilter(id, q.search), { skip: q.skip, limit: q.limit }),
  [PLATFORM_TENANT_DATA.CUSTOMERS]: (id, q) =>
    customerService.listCustomers({ skip: q.skip, limit: q.limit, search: q.search, includeStorefront: true }, id),
  [PLATFORM_TENANT_DATA.DOMAINS]: async (id) => {
    const items = await domainService.listDomains(id);
    return { items, total: items.length };
  },
  [PLATFORM_TENANT_DATA.CHANNELS]: async (id) => {
    const items = await listConnections(id);
    return { items, total: items.length };
  },
});

/** Read-only view of one tenant's records, via each feature's own service. */
async function getTenantData(id, kind, query) {
  const reader = DATA_READERS[kind];
  if (!reader) throw httpError("Unknown data type", 400);
  await findTenantOr404(id, "_id");
  const { items, total } = await reader(toObjectId(id), query);
  return { items, total };
}

module.exports = {
  listTenants,
  getTenantDetail,
  createTenant,
  changeTenantStatus,
  requestPurge,
  getTenantData,
  hostsSuperadmin,
};
