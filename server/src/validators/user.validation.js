// validators/user.validation.js

const Joi = require("joi");
const { PASSWORD_LENGTH } = require("../constants/user.constants");

const updateUser = {
  body: Joi.object({
    first_name: Joi.string().trim().min(1).max(50).required(),
    last_name: Joi.string().trim().min(1).max(50).required(),
  }),
};

const setTwoFactor = {
  body: Joi.object({
    enabled: Joi.boolean().required(),
    // Turning it off needs the password; turning it on doesn't.
    current_password: Joi.when("enabled", {
      is: false,
      then: Joi.string().min(1).max(PASSWORD_LENGTH.MAX).required(),
      otherwise: Joi.any().strip(),
    }),
  }),
};

module.exports = { updateUser, setTwoFactor };
