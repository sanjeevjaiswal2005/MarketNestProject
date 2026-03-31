/**
 * Global error handling middleware.
 * Express recognizes this as error middleware because it has 4 parameters (err, req, res, next).
 * This is the last middleware in the chain — it catches all errors forwarded via next(err).
 */
const errorMiddleware = (err, req, res, next) => {
  console.error(`[Error] ${err.message}`, {
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  // Mongoose duplicate key error (e.g., duplicate email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(409).json({
      success: false,
      message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format",
    });
  }

  // Multer file upload errors
  if (err.name === "MulterError") {
    const messages = {
      LIMIT_FILE_SIZE: "File too large. Maximum size is 5MB",
      LIMIT_FILE_COUNT: "Too many files. Maximum 5 images allowed",
    };
    return res.status(400).json({
      success: false,
      message: messages[err.code] || "File upload error",
    });
  }

  // Custom application errors
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Generic server error — hide details in production
  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === "development" ? err.message : "Internal server error",
  });
};

module.exports = errorMiddleware;
