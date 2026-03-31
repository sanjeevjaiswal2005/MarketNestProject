/**
 * Wraps async route handlers to automatically catch and forward errors
 * to Express's next() error middleware — eliminates repetitive try/catch blocks.
 *
 * Usage: router.get('/route', asyncHandler(async (req, res) => { ... }))
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
