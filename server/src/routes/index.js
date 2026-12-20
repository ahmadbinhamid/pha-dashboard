// routes/index.js

const router = require("express").Router();
const { success } = require("../utils/http/response");

router.get("/health", (req, res) => {
  success(res, { uptime: process.uptime() }, "OK");
});

router.use("/auth", require("./auth.routes"));
router.use("/user", require("./user.routes"));
router.use("/attachment", require("./attachment.routes"));
router.use("/category", require("./category.routes"));
router.use("/customer", require("./customer.routes"));
router.use("/business", require("./business.routes"));
router.use("/location", require("./location.routes"));
router.use("/product", require("./product.routes"));
router.use("/inventory", require("./inventory.routes"));
router.use("/order", require("./order.routes"));
router.use("/refund", require("./refund.routes"));
router.use("/payment", require("./payment.routes"));
router.use("/ebay", require("./ebay.routes"));
router.use("/google", require("./google.routes"));
router.use("/meta", require("./meta.routes"));
router.use("/listings", require("./listing.routes"));
router.use("/channels", require("./channel.routes"));
router.use("/category-mappings", require("./category-mapping.routes"));
router.use("/inquiry", require("./inquiry.routes"));
router.use("/newsletter", require("./newsletter.routes"));
router.use("/checkout-recovery", require("./checkout-recovery.routes"));
router.use("/demo-request", require("./demo-request.routes"));
router.use("/vehicle-model", require("./vehicle-model.routes"));
router.use("/dashboard", require("./dashboard.routes"));
router.use("/reports", require("./reports.routes"));
router.use("/tenant-settings", require("./tenant-settings.routes"));
router.use("/domains", require("./domain.routes"));
router.use("/notification", require("./notification.routes"));
router.use("/push", require("./push.routes"));
router.use("/members", require("./member.routes"));
router.use("/roles", require("./role.routes"));
router.use("/invitations", require("./invitation.routes"));
router.use("/tags", require("./tag.routes"));
router.use("/shipping", require("./shipping.routes"));
router.use("/storefront", require("./storefront.routes"));
router.use("/discounts", require("./discount.routes"));
router.use("/campaigns", require("./campaign.routes"));
router.use("/seo", require("./seo.routes"));
router.use("/chat", require("./chat.routes"));
router.use("/feedback", require("./feedback.routes"));
router.use("/platform", require("./platform.routes"));
router.use("/onboarding", require("./onboarding.routes"));
router.use("/impersonation", require("./impersonation.routes"));

module.exports = router;
