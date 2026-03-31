const express = require("express");
const { getDashboardSummary } = require("../controllers/dashboard.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");

const router = express.Router();

// GET /api/dashboard/summary — brand stats (protected, brand role only)
router.get("/summary", authenticate, authorize("brand"), getDashboardSummary);

module.exports = router;
