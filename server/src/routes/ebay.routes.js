// routes/ebay.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission, requireIntegration } = require("../middlewares/auth");
const { INTEGRATION_KEY } = require("../constants/module.constants");
const validate = require("../middlewares/validate");
const connectV = require("../validators/oauth-connect.validation");
const pagination = require("../middlewares/pagination");
const v = require("../validators/ebay.listing.validation");
const settingsV = require("../validators/ebay.settings.validation");
const ctrl = require("../controllers/ebay.controller");
const listingCtrl = require("../controllers/ebay.listing.controller");
const genericListingCtrl = require("../controllers/listing.controller");
const { forPlatform, validateListingCreate, validateListingUpdate } = require("../middlewares/validateListing");
const { MARKETPLACE_PLATFORM } = require("../constants/marketplace.constants");

const EBAY = MARKETPLACE_PLATFORM.EBAY;

// ── eBay account / settings ──
router.get("/status", auth(), requirePermission("integrations.view"), asyncHandler(ctrl.getStatus));
router.get("/settings", auth(), requirePermission("integrations.view"), asyncHandler(ctrl.getSettings));
router.put("/settings", auth(), requirePermission("integrations.update"), validate(settingsV.updateSettings), asyncHandler(ctrl.updateSettings));
router.get("/category-suggestions", auth(), requirePermission("listings.view"), asyncHandler(ctrl.getCategorySuggestions));
router.get("/condition-policies", auth(), requirePermission("listings.view"), asyncHandler(ctrl.getConditionPolicies));
// The eBay settings form needs these without the listings module.
router.get("/business-policies", auth(), requirePermission("listings.view", "integrations.view"), asyncHandler(ctrl.getBusinessPolicies));
router.get("/category-aspects", auth(), requirePermission("listings.view"), asyncHandler(ctrl.getCategoryAspects));

// ── eBay listings: list/read/delete/push stay eBay-shaped ──

// NOTE: deprecated alias of POST /listings; kept for cached frontends.
router.post("/listings", auth(), requirePermission("listings.create"), requireIntegration(INTEGRATION_KEY.EBAY), forPlatform(EBAY), validateListingCreate, asyncHandler(genericListingCtrl.createListing));
router.get(
  "/listings",
  auth(), requirePermission("listings.view"),
  pagination(),
  validate(v.listListings),
  asyncHandler(listingCtrl.getListings),
);
router.get("/listings/:id", auth(), requirePermission("listings.view"), validate(v.byIdParam), asyncHandler(listingCtrl.getListing));
// NOTE: deprecated alias of PUT /listings/:id; kept for cached frontends.
router.put("/listings/:id", auth(), requirePermission("listings.update"), forPlatform(EBAY), validateListingUpdate, asyncHandler(genericListingCtrl.updateListing));
router.delete("/listings/:id", auth(), requirePermission("listings.delete"), validate(v.byIdParam), asyncHandler(listingCtrl.deleteListing));
router.post("/listings/:id/push", auth(), requirePermission("listings.update"), validate(v.byIdParam), asyncHandler(listingCtrl.pushListing));

// Public, app-wide: eBay's Marketplace Account Deletion notifications.
router.get("/account-deletion", asyncHandler(ctrl.handleAccountDeletionChallenge));
router.post("/account-deletion", asyncHandler(ctrl.handleAccountDeletion));

// Webhook: no JWT, HMAC-verified; opaque `wt` param picks the tenant.
router.get("/webhook", asyncHandler(ctrl.handleWebhookChallenge));
router.post("/webhook", asyncHandler(ctrl.handleWebhook));

// Admin — register webhook subscription with eBay
router.post("/webhook/subscribe", auth(), requirePermission("integrations.update"), asyncHandler(ctrl.subscribeWebhook));

// ── OAuth consent flow ──
router.get("/oauth/connect-url", auth(), requirePermission("integrations.update"), requireIntegration(INTEGRATION_KEY.EBAY), asyncHandler(ctrl.getConnectUrl));
// Public — eBay redirects the browser here directly, no JWT available.
router.get("/oauth/callback", asyncHandler(ctrl.oauthCallback));
router.post("/oauth/finish", auth(), requirePermission("integrations.update"), requireIntegration(INTEGRATION_KEY.EBAY), validate(connectV.finishConnect), asyncHandler(ctrl.finishOAuth));

module.exports = router;
