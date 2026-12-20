// middlewares/dashboardWidgets.js
// Gates dashboard data per widget; runs after auth().

const membershipService = require("../services/membership.service");
const { DASHBOARD_WIDGET, REPORTS_WIDGETS } = require("../constants/dashboard.constants");
const { unauthorized, forbidden } = require("../utils/http/response");

/** Widgets these permissions open; without dashboard.view, only Reports'. */
function visibleWidgets(granted) {
  const onDashboard = granted.includes("dashboard.view")
    ? Object.values(DASHBOARD_WIDGET).filter((w) => granted.includes(`dashboard.${w}`))
    : [];
  return new Set([...onDashboard, ...(granted.includes("reports.view") ? REPORTS_WIDGETS : [])]);
}

/** Any of `widgets`; req.widgets tells the handler which figures to send. */
const requireWidget =
  (...widgets) =>
  (req, res, next) => {
    if (!req.user) return unauthorized(res, "Unauthorized");
    if (!req.tenantId) return forbidden(res, "Select an organisation to continue");
    req.widgets = visibleWidgets(membershipService.requestPermissions(req));
    if (widgets.some((w) => req.widgets.has(w))) return next();
    return forbidden(res, `Missing permission: ${widgets.map((w) => `dashboard.${w}`).join(" or ")}`);
  };

module.exports = { requireWidget, visibleWidgets };
