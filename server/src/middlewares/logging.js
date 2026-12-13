// middlewares/logging.js
// Request and error logs; headers, bodies and link tokens are never written.

const expressWinston = require("express-winston");
const winston = require("winston");
const { logger } = require("../loaders/logging");
const { redactUrl } = require("../utils/http/redactUrl");

const REQUEST_FIELDS = ["method", "url", "originalUrl", "httpVersion"];
const URL_FIELDS = new Set(["url", "originalUrl"]);

const requestFilter = (req, field) => (URL_FIELDS.has(field) ? redactUrl(req[field]) : req[field]);

const requestLogger = expressWinston.logger({
  winstonInstance: logger,
  meta: true,
  msg: (req, res) => `HTTP ${req.method} ${redactUrl(req.url)} ${res.statusCode} ${res.responseTime}ms`,
  dynamicMeta: (req) => ({
    requestId: req.id,
    userAgent: req.get("user-agent"),
    ip: req.ip,
  }),
  requestWhitelist: REQUEST_FIELDS,
  requestFilter,
  responseWhitelist: ["statusCode", "responseTime"],
});

const errorLogger = expressWinston.errorLogger({
  winstonInstance: logger,
  format: winston.format.json(),
  dynamicMeta: (req) => ({ requestId: req.id }),
  requestWhitelist: REQUEST_FIELDS,
  requestFilter,
});

module.exports = { requestLogger, errorLogger };
