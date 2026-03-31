const { validationResult } = require("express-validator");
const User = require("../models/user.model");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} = require("../services/token.service");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const asyncHandler = require("../utils/asyncHandler");

/**
 * POST /api/auth/signup
 * Register a new user with name, email, password, and role.
 */
const signup = asyncHandler(async (req, res) => {
  // Validate incoming request body
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 400, "Validation failed", errors.array());
  }

  const { name, email, password, role } = req.body;

  // Check for existing user
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return errorResponse(res, 409, "An account with this email already exists");
  }

  // Password is hashed in the model's pre-save hook
  const user = await User.create({ name, email, password, role });

  // Generate tokens immediately so user is logged in after signup
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  setRefreshTokenCookie(res, refreshToken);

  return successResponse(res, 201, "Account created successfully", {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    accessToken,
  });
});

/**
 * POST /api/auth/login
 * Authenticate user with email/password and issue tokens.
 */
const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 400, "Validation failed", errors.array());
  }

  const { email, password } = req.body;

  // Explicitly select password since it's excluded by default in the schema
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    // Use a generic message to prevent user enumeration attacks
    return errorResponse(res, 401, "Invalid email or password");
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    return errorResponse(res, 401, "Invalid email or password");
  }

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  setRefreshTokenCookie(res, refreshToken);

  return successResponse(res, 200, "Login successful", {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    accessToken,
  });
});

/**
 * POST /api/auth/logout
 * Clear the refresh token cookie to log the user out.
 */
const logout = asyncHandler(async (req, res) => {
  clearRefreshTokenCookie(res);
  return successResponse(res, 200, "Logged out successfully");
});

/**
 * POST /api/auth/refresh
 * Exchange a valid refresh token (from cookie) for a new access token.
 * This allows seamless re-authentication when the access token expires.
 */
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.cookies;

  if (!refreshToken) {
    return errorResponse(res, 401, "Refresh token not found");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    clearRefreshTokenCookie(res);
    return errorResponse(res, 401, "Invalid or expired refresh token. Please log in again.");
  }

  // Verify user still exists in DB
  const user = await User.findById(decoded.userId);
  if (!user) {
    clearRefreshTokenCookie(res);
    return errorResponse(res, 401, "User not found. Please log in again.");
  }

  // Issue a new access token
  const accessToken = generateAccessToken(user._id, user.role);

  return successResponse(res, 200, "Token refreshed successfully", {
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

module.exports = { signup, login, logout, refresh };
