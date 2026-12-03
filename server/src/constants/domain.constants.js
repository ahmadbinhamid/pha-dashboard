// constants/domain.constants.js

const DOMAIN_STATUS = Object.freeze({
  PENDING: "pending", // not yet DNS-verified
  ACTIVE: "active", // TXT confirmed; safe for CORS/payment-domain use
  SUSPENDED: "suspended", // re-verify found TXT missing; kept, not deleted
});

module.exports = { DOMAIN_STATUS };
