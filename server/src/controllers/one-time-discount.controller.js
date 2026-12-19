// controllers/one-time-discount.controller.js
// Staff-issued single-use codes under Storefront → Discounts.

const oneTime = require("../services/one-time-discount.service");
const { handle, toPage } = require("../utils/http/handle");

exports.list = handle(async (req) => {
  const { skip, limit } = req.pagination;
  const { status, search } = req.query;
  return toPage(req.pagination, await oneTime.list(req.tenantId, { status, search, skip, limit }));
});

exports.generate = handle((req) => oneTime.generate(req.tenantId, req.user, req.body), {
  message: "Discount code generated",
  status: "created",
});

exports.getDetail = handle((req) => oneTime.getDetail(req.tenantId, req.params.id));

exports.sendEmail = handle((req) => oneTime.sendEmail(req.tenantId, req.params.id, req.user, req.body), {
  message: "Discount code emailed",
});

exports.disable = handle((req) => oneTime.disable(req.tenantId, req.params.id, req.user), {
  message: "Discount code disabled",
});
