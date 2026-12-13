// utils/http/response.js
// The API's one response shape.

const _ = require("lodash");
const { logger } = require("../../loaders/logging");
const { sendErrorAlert } = require("../emailSender");

const success = (response, data, message = "OK", token) => {
  const payload = { status: "Success", message };
  if (data !== undefined) _.extend(payload, { data });
  if (token) _.extend(payload, { token });
  return response.status(200).json(payload);
};

const created = (response, data, message = "Created") => {
  const payload = { status: "Success", message };
  if (data !== undefined) _.extend(payload, { data });
  return response.status(201).json(payload);
};

const GENERIC_FAILURE = "Something went wrong on our side. Please try again.";

// Only deliberate errors keep their text; anything else could leak internals.
function describeError(err) {
  if (Number.isInteger(err?.status)) return { status: err.status, message: err.message };
  if (err?.name === "ValidationError") return { status: 400, message: err.message };
  if (err?.name === "CastError") return { status: 400, message: `Invalid ${err.path}` };
  if (err?.code === 11000) return { status: 409, message: "That already exists" };
  return { status: 500, message: err?.expose ? err.message : GENERIC_FAILURE };
}

const systemfailure = (response, err) => {
  const { status, message } = describeError(err);

  // A deliberate httpError (has .status) is handled, so no stack or error level.
  if (Number.isInteger(err?.status)) {
    logger.warn({ message: err.message, type: "systemfailure", status: err.status });
  } else {
    logger.error({
      message: err?.message || "System failure",
      type: "systemfailure",
      stack: err?.stack || null,
    });
  }

  if (
    [
      "MongooseServerSelectionError",
      "MongoNetworkError",
      "MongoTimeoutError",
    ].includes(err?.name) &&
    process.env.APP_ENV === "production"
  ) {
    // sendErrorAlert never rejects; `void` marks fire-and-forget as deliberate.
    void sendErrorAlert(
      "🚨 MongoDB Connection Error",
      `${err?.name}\n\n${err?.stack || ""}`,
    );
  }

  return response
    .status(status)
    .json({ status: "Fail", systemfailure: true, message, data: null });
};

const requestfailure = (response, err, jsonerr = null) => {
  const status = err?.status && Number.isInteger(err.status) ? err.status : 404;
  const message =
    typeof err === "object" && err.message ? err.message : String(err);

  logger.error({
    message: err?.message || "Unhandled error",
    type: "requestfailure",
    stack: err?.stack || null,
  });

  return response
    .status(status)
    .json({ status: "Fail", systemfailure: false, message, jsonerr });
};

const badRequest = (response, message = "Bad Request") =>
  response
    .status(400)
    .json({ status: "Fail", systemfailure: false, message, data: null });
const requestConflict = (response, message = "Conflict") =>
  response
    .status(409)
    .json({ status: "Fail", systemfailure: false, message, data: null });
const unauthorized = (response, message = "Unauthorized") =>
  response
    .status(401)
    .json({ status: "Fail", systemfailure: false, message, data: null });
// `code` lands in jsonerr.code, which the dashboard client reads.
const forbidden = (response, message = "Forbidden", code = null) =>
  response.status(403).json({
    status: "Fail",
    systemfailure: false,
    message,
    data: null,
    ...(code && { jsonerr: { code } }),
  });
const notFound = (response, message = "Not Found") =>
  response
    .status(404)
    .json({ status: "Fail", systemfailure: false, message, data: null });

const validationError = (response, errors) =>
  response
    .status(422)
    .json({ status: "Fail", systemfailure: false, message: "Validation failed", errors, data: null });

module.exports = {
  success,
  created,
  badRequest,
  systemfailure,
  requestfailure,
  requestConflict,
  unauthorized,
  forbidden,
  notFound,
  validationError,
};
