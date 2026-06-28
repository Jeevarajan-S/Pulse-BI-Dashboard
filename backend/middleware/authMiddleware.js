const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const ApiError = require('../utils/ApiError');
const { query } = require('../config/db');

/**
 * Verifies the Bearer JWT and attaches req.user = { id, role, email, name }
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Not authorized, no token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, 'Not authorized, token invalid or expired');
  }

  const result = await query(
    'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
    [decoded.id]
  );

  const user = result.rows[0];
  if (!user) {
    throw new ApiError(401, 'Not authorized, user no longer exists');
  }
  if (!user.is_active) {
    throw new ApiError(403, 'This account has been deactivated');
  }

  req.user = user;
  next();
});

/**
 * Restricts a route to specific roles.
 * Usage: authorize('admin') or authorize('admin', 'analyst')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApiError(403, `Access denied. Requires role: ${roles.join(' or ')}`);
    }
    next();
  };
};

module.exports = { protect, authorize };
