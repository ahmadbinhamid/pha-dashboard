// constants/push.constants.js
// Web push: job name, delivery limits and the push services we trust.

const PUSH_JOB = Object.freeze({ SEND: "send" });

// The server POSTs to a client-supplied URL, so only known hosts pass.
const PUSH_SERVICE_HOSTS = Object.freeze([
  "fcm.googleapis.com",
  "jmt17.google.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
]);

const PUSH_LIMITS = Object.freeze({
  // How long a push service holds an alert for an offline device.
  TTL_SECONDS: 24 * 60 * 60,
  SEND_TIMEOUT_MS: 10_000,
  // Opening the dashboard renews a device; silent ones expire after this.
  DEVICE_EXPIRY_SECONDS: 180 * 24 * 60 * 60,
});

module.exports = { PUSH_JOB, PUSH_SERVICE_HOSTS, PUSH_LIMITS };
