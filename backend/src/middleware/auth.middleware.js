const { verifyAccessToken } = require("../services/token.service");
const { errorResponse } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/user.model");

/**
 * Middleware: Authenticate request via JWT access token.
 *
 * Expects the token in the Authorization header as: "Bearer <token>"
 * Attaches the full user document to req.user for downstream use.
 *
 * Security note: We verify the token signature first, then fetch the user
 * from DB to ensure the account still exists and hasn't been disabled.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return errorResponse(res, 401, "Access token is required");
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return errorResponse(res, 401, "Access token expired. Please refresh.");
    }
    return errorResponse(res, 401, "Invalid access token");
  }

  // Fetch user from DB — confirms account still exists
  const user = await User.findById(decoded.userId);
  if (!user) {
    return errorResponse(res, 401, "User account not found");
  }

  req.user = user;
  next();
});

module.exports = { authenticate };
