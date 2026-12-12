const { executeQuery } = require('../config/database');

class AdminAuditLog {
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        actor_user_id INT NOT NULL,
        action VARCHAR(100) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id VARCHAR(100),
        details JSON,
        ip_address VARCHAR(45),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_actor (actor_user_id),
        INDEX idx_action (action),
        INDEX idx_created_at (created_at)
      )
    `;
    await executeQuery(query);
  }

  static async log({ actorUserId, action, targetType, targetId = null, details = null, ipAddress = null }) {
    const query = `
      INSERT INTO admin_audit_logs (actor_user_id, action, target_type, target_id, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    return executeQuery(query, [
      actorUserId,
      action,
      targetType,
      targetId ? String(targetId) : null,
      details ? JSON.stringify(details) : null,
      ipAddress
    ]);
  }

  static async getRecent(limit = 50) {
    const query = `
      SELECT l.*, u.email AS actor_email, u.first_name AS actor_first_name, u.last_name AS actor_last_name
      FROM admin_audit_logs l
      LEFT JOIN users u ON l.actor_user_id = u.id
      ORDER BY l.created_at DESC
      LIMIT ?
    `;
    return executeQuery(query, [Number(limit) || 50]);
  }
}

module.exports = AdminAuditLog;
