// utils/http/httpError.js
// Error with an HTTP .status (read by systemfailure and the breaker).

function httpError(message, status, props = {}) {
  return Object.assign(new Error(message), { status, ...props });
}

/** A 500 whose text staff may read, e.g. what a marketplace answered. */
function exposedError(message) {
  return Object.assign(new Error(message), { expose: true });
}

module.exports = { httpError, exposedError };
