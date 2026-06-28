const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT for a user payload.
 * @param {{id:number, role:string, email:string}} user
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
};

module.exports = { generateToken };
