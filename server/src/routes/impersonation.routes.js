// routes/impersonation.routes.js
// Used only with an impersonation token; the console starts sessions.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth } = require("../middlewares/auth");
const ctrl = require("../controllers/impersonation.controller");

router.use(auth());

router.get("/current", asyncHandler(ctrl.current));
router.post("/exit", asyncHandler(ctrl.exit));

module.exports = router;
