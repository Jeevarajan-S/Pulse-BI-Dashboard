const { query } = require('../config/db');

/**
 * Fire-and-forget audit logging. Never throws — logging failures
 * should not break the primary request.
 */
const logAction = async (userId, action, entity, entityId, details = {}) => {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId || null, action, entity, entityId || null, JSON.stringify(details)]
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Audit log failed:', err.message);
  }
};

module.exports = { logAction };
