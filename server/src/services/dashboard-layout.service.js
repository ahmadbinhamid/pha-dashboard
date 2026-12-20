// services/dashboard-layout.service.js
// Saves how one person arranged their home page.

const DashboardLayout = require("../models/DashboardLayout");

const toLayout = (doc) => (doc ? { widgets: doc.widgets, hidden: doc.hidden } : null);

/** null until they first customise; the app then shows its own default. */
async function getLayout(tenantId, userId) {
  const doc = await DashboardLayout.findOne({ tenant_id: tenantId, user_id: userId }).select("-_id widgets hidden").lean();
  return toLayout(doc);
}

async function saveLayout(tenantId, userId, { widgets, hidden }) {
  const doc = await DashboardLayout.findOneAndUpdate(
    { tenant_id: tenantId, user_id: userId },
    { $set: { widgets, hidden } },
    { upsert: true, returnDocument: "after", runValidators: true },
  ).lean();
  return toLayout(doc);
}

/** Back to the app's default arrangement. */
async function resetLayout(tenantId, userId) {
  await DashboardLayout.deleteOne({ tenant_id: tenantId, user_id: userId });
  return null;
}

module.exports = { getLayout, saveLayout, resetLayout };
