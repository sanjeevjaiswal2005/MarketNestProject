const { errorResponse } = require("../utils/apiResponse");

/**
 * Role-based authorization middleware factory.
 *
 * Usage: router.post('/products', authenticate, authorize('brand'), createProduct)
 *
 * Returns a middleware that checks if req.user.role is in the allowed roles.
 * Must be used AFTER the authenticate middleware (requires req.user to be set).
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, "Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `Access denied. Required role: ${allowedRoles.join(" or ")}. Your role: ${req.user.role}`
      );
    }

    next();
  };
};

module.exports = { authorize };
