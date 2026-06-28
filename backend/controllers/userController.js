const asyncHandler = require('express-async-handler');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { logAction } = require('../utils/auditLogger');

// @desc    List all users (admin only)
// @route   GET /api/users
const getUsers = asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT id, name, email, role, is_active, last_login_at, created_at FROM users ORDER BY created_at DESC'
  );
  res.json({ success: true, data: result.rows });
});

// @desc    Toggle a user's active status
// @route   PUT /api/users/:id/status
const updateUserStatus = asyncHandler(async (req, res) => {
  const { is_active } = req.body;
  const result = await query(
    'UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, name, email, role, is_active',
    [is_active, req.params.id]
  );
  if (!result.rows[0]) throw new ApiError(404, 'User not found');

  await logAction(req.user.id, 'UPDATE', 'users', req.params.id, { is_active });
  res.json({ success: true, data: result.rows[0] });
});

// @desc    Update a user's role
// @route   PUT /api/users/:id/role
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'analyst'].includes(role)) {
    throw new ApiError(400, 'Role must be admin or analyst');
  }

  const result = await query(
    'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, is_active',
    [role, req.params.id]
  );
  if (!result.rows[0]) throw new ApiError(404, 'User not found');

  await logAction(req.user.id, 'UPDATE', 'users', req.params.id, { role });
  res.json({ success: true, data: result.rows[0] });
});

// @desc    Delete a user
// @route   DELETE /api/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  if (parseInt(req.params.id, 10) === req.user.id) {
    throw new ApiError(400, 'You cannot delete your own account');
  }
  const result = await query('DELETE FROM users WHERE id = $1 RETURNING id', [req.params.id]);
  if (!result.rows[0]) throw new ApiError(404, 'User not found');

  await logAction(req.user.id, 'DELETE', 'users', req.params.id, {});
  res.json({ success: true, message: 'User deleted successfully' });
});

module.exports = { getUsers, updateUserStatus, updateUserRole, deleteUser };
