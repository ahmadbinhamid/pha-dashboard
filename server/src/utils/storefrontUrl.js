// utils/storefrontUrl.js
// Public storefront links, built from the tenant's resolved origin.

const { STOREFRONT_PATH } = require("../constants/seo.constants");

const trimSlash = (origin) => String(origin).replace(/\/+$/, "");

/** The storefront's own product route, e.g. https://shop.example/product/x. */
const storefrontProductUrl = (origin, slug) => `${trimSlash(origin)}${STOREFRONT_PATH.PRODUCT}/${encodeURIComponent(slug)}`;

module.exports = { storefrontProductUrl };
