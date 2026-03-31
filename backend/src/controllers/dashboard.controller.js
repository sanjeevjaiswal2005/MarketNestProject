const Product = require("../models/product.model");
const { successResponse } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

/**
 * GET /api/dashboard/summary
 * Brand only: Aggregated stats for the brand's dashboard.
 * Returns total, published, draft, and archived (soft-deleted) counts.
 */
const getDashboardSummary = asyncHandler(async (req, res) => {
  // MongoDB aggregation pipeline to compute all counts in a single DB round-trip
  const stats = await Product.aggregate([
    {
      $match: { brand: req.user._id },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        published: {
          $sum: {
            $cond: [{ $and: [{ $eq: ["$status", "published"] }, { $eq: ["$isDeleted", false] }] }, 1, 0],
          },
        },
        draft: {
          $sum: {
            $cond: [{ $and: [{ $eq: ["$status", "draft"] }, { $eq: ["$isDeleted", false] }] }, 1, 0],
          },
        },
        archived: {
          $sum: { $cond: [{ $eq: ["$isDeleted", true] }, 1, 0] },
        },
      },
    },
    {
      $project: { _id: 0 }, // Exclude _id from result
    },
  ]);

  const summary = stats[0] || {
    total: 0,
    published: 0,
    draft: 0,
    archived: 0,
  };

  return successResponse(res, 200, "Dashboard summary fetched", { summary });
});

module.exports = { getDashboardSummary };
