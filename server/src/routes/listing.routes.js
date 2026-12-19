// routes/listing.routes.js
// Generic listing CRUD; create/update pick the platform's schema and writer.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission, requireIntegration } = require("../middlewares/auth");
const { LISTING_PLATFORM_INTEGRATION } = require("../constants/module.constants");
const validate = require("../middlewares/validate");
const pagination = require("../middlewares/pagination");
const v = require("../validators/listing.validation");
const { validateListingCreate, validateListingUpdate } = require("../middlewares/validateListing");
const ctrl = require("../controllers/listing.controller");

// After validateListing*, which settles req.listingPlatform.
const platformIntegration = requireIntegration((req) => LISTING_PLATFORM_INTEGRATION[req.listingPlatform] ?? null);

router.post("/", auth(), requirePermission("listings.create"), validateListingCreate, platformIntegration, asyncHandler(ctrl.createListing));
router.get("/", auth(), requirePermission("listings.view"), pagination(), validate(v.listListings), asyncHandler(ctrl.getListings));
router.get("/:id", auth(), requirePermission("listings.view"), validate(v.byIdParam), asyncHandler(ctrl.getListing));
router.put("/:id", auth(), requirePermission("listings.update"), validateListingUpdate, platformIntegration, asyncHandler(ctrl.updateListing));
router.delete("/:id", auth(), requirePermission("listings.delete"), validate(v.byIdParam), asyncHandler(ctrl.deleteListing));
router.post("/:id/push", auth(), requirePermission("listings.update"), validate(v.byIdParam), asyncHandler(ctrl.pushListing));

module.exports = router;
