const jwt = require("jsonwebtoken");

/**
 * Token Service — centralizes all JWT operations.
 * Access tokens are short-lived (15m) and sent in the response body.
 * Refresh tokens are long-lived (7d) and stored in an httpOnly cookie.
 */

/**
 * Generate a short-lived JWT access token.
 * Payload contains userId and role for authorization checks.
 */
const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "15m" }
  );
};

/**
 * Generate a long-lived JWT refresh token.
 * Only contains userId to minimize exposure if token is compromised.
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "7d" }
  );
};

/**
 * Verify an access token and return the decoded payload.
 * Throws JsonWebTokenError or TokenExpiredError on failure.
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
};

/**
 * Verify a refresh token and return the decoded payload.
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
};

/**
 * Set refresh token as a secure httpOnly cookie.
 * httpOnly prevents JS access; Secure flag required in production.
 * SameSite=Strict prevents CSRF.
 */
const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  });
};

/**
 * Clear the refresh token cookie on logout.
 */
const clearRefreshTokenCookie = (res) => {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
  });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
};
