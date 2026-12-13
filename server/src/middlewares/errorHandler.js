// middlewares/errorHandler.js

const { systemfailure, requestfailure } = require("../utils/http/response");

module.exports = (err, req, res, _next) => {
  // 404s that bubble up intentionally
  if (err.status === 404) return requestfailure(res, err);
  return systemfailure(res, err);
};
