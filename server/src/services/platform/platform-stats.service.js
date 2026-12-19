// services/platform/platform-stats.service.js
// Overview: dealers by status, onboarding, sign-ups, users, usage, orders.

const Tenant = require("../../models/Tenant");
const User = require("../../models/User");
const Order = require("../../models/Order");
const { excludeAbandonedCheckouts } = require("../../utils/orderVisibility");
const { TENANT_STATUS } = require("../../constants/tenant.constants");
const { ORDER_STATUS } = require("../../constants/order.constants");
const { SIGNUP_TREND_MONTHS } = require("../../constants/platform.constants");
const { MODULE_KIND } = require("../../constants/module.constants");
const { countByStatus } = require("./platform-onboarding.service");
const { listModules } = require("./platform-module.service");

const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 30;
const RECENT_TENANTS = 5;

function monthsBack(now, months) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
}

// Every month present, zero-filled, so the chart has no gaps.
function fillMonths(rows, from, months) {
  const byKey = new Map(rows.map((r) => [r._id, r.count]));
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1));
    const key = d.toISOString().slice(0, 7);
    return { month: key, count: byKey.get(key) ?? 0 };
  });
}

async function getOverview(now = new Date()) {
  const trendFrom = monthsBack(now, SIGNUP_TREND_MONTHS);
  const recentFrom = new Date(now.getTime() - RECENT_DAYS * DAY_MS);

  const [byStatus, signups, users, orders, recentTenants, onboarding, recentOnboarded, modules, integrations] = await Promise.all([
    Tenant.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Tenant.aggregate([
      { $match: { created_at: { $gte: trendFrom } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, count: { $sum: 1 } } },
    ]),
    User.countDocuments({}),
    Order.aggregate([
      { $match: { created_at: { $gte: recentFrom }, ...excludeAbandonedCheckouts() } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          revenue_cents: { $sum: { $cond: [{ $ne: ["$status", ORDER_STATUS.CANCELLED] }, "$total", 0] } },
        },
      },
    ]),
    Tenant.find({}).select("name slug code status created_at").sort({ created_at: -1 }).limit(RECENT_TENANTS).lean(),
    countByStatus(),
    Tenant.find({ onboarding_application_id: { $ne: null } })
      .select("name code status created_at primary_contact_name")
      .sort({ created_at: -1 })
      .limit(RECENT_TENANTS)
      .lean(),
    listModules(MODULE_KIND.MODULE),
    listModules(MODULE_KIND.INTEGRATION),
  ]);
  const usage = (rows) => rows.map(({ key, name, is_active, tenant_count }) => ({ key, name, is_active, tenant_count }));

  const tenants = Object.fromEntries(Object.values(TENANT_STATUS).map((s) => [s, 0]));
  for (const row of byStatus) tenants[row._id] = row.count;

  return {
    tenants: { ...tenants, total: byStatus.reduce((sum, r) => sum + r.count, 0) },
    users,
    orders_30d: { count: orders[0]?.count ?? 0, revenue_cents: orders[0]?.revenue_cents ?? 0 },
    signups: fillMonths(signups, trendFrom, SIGNUP_TREND_MONTHS),
    recent_tenants: recentTenants,
    onboarding,
    recent_onboarded: recentOnboarded,
    module_usage: usage(modules),
    integration_usage: usage(integrations),
  };
}

module.exports = { getOverview };
