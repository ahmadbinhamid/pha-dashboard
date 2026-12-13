// validators/push.validation.js

const Joi = require("joi");
const { PUSH_SERVICE_HOSTS } = require("../constants/push.constants");

const isPushServiceHost = (host) => PUSH_SERVICE_HOSTS.some((known) => host === known || host.endsWith(`.${known}`));

// Any other URL would let a member make this server call hosts they pick.
const endpoint = Joi.string()
  .uri({ scheme: "https" })
  .max(2000)
  .required()
  .custom((value, helpers) => (isPushServiceHost(new URL(value).hostname) ? value : helpers.error("any.invalid")));

const key = Joi.string().base64({ urlSafe: true, paddingRequired: false }).max(200).required();

const registerDevice = {
  body: Joi.object({ endpoint, keys: Joi.object({ p256dh: key, auth: key }).required() }),
};

const removeDevice = {
  body: Joi.object({ endpoint }),
};

module.exports = { registerDevice, removeDevice };
