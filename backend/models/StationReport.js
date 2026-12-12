const { executeQuery } = require('../config/database');

class StationReport {
  static async createTables() {
    await executeQuery(`
      CREATE TABLE IF NOT EXISTS station_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        station_id INT NOT NULL,
        user_id INT NOT NULL,
        connector_id INT NULL,
        report_type ENUM(
          'working',
          'not_working',
          'occupied',
          'slow_charging',
          'incorrect_connector',
          'station_closed',
          'incorrect_location',
          'other'
        ) NOT NULL,
        description TEXT,
        photo_url VARCHAR(500),
        status ENUM('pending', 'under_review', 'approved', 'rejected', 'resolved') DEFAULT 'pending',
        resolution_notes TEXT,
        reviewed_by INT NULL,
        reviewed_at DATETIME NULL,
        expires_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_station_status (station_id, status),
        INDEX idx_expires_at (expires_at)
      )
    `);

    await executeQuery(`
      CREATE TABLE IF NOT EXISTS station_status_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        station_id INT NOT NULL,
        status ENUM('available', 'occupied', 'out_of_service', 'temporarily_unavailable', 'unknown') NOT NULL,
        source ENUM('operator_confirmed', 'integrated_live', 'user_reported', 'unknown') NOT NULL DEFAULT 'unknown',
        changed_by INT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
        INDEX idx_station_created (station_id, created_at)
      )
    `);
  }

  static async create({ stationId, userId, connectorId = null, reportType, description = '', photoUrl = null, freshnessHours = 24 }) {
    const query = `
      INSERT INTO station_reports (station_id, user_id, connector_id, report_type, description, photo_url, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))
    `;
    const result = await executeQuery(query, [
      stationId,
      userId,
      connectorId,
      reportType,
      description,
      photoUrl,
      Number(freshnessHours) || 24
    ]);
    return { id: result.insertId, station_id: stationId, report_type: reportType, status: 'pending' };
  }

  static async getByStation(stationId, { includeExpired = false } = {}) {
    const freshnessClause = includeExpired ? '' : 'AND (r.expires_at IS NULL OR r.expires_at > NOW())';
    const query = `
      SELECT r.*, u.first_name, u.last_name
      FROM station_reports r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.station_id = ? ${freshnessClause}
      ORDER BY r.created_at DESC
      LIMIT 50
    `;
    return executeQuery(query, [stationId]);
  }

  static async getQueue(status = 'pending', limit = 50) {
    const query = `
      SELECT r.*, s.name AS station_name, u.email AS reporter_email
      FROM station_reports r
      LEFT JOIN stations s ON r.station_id = s.id
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.status = ?
      ORDER BY r.created_at DESC
      LIMIT ?
    `;
    return executeQuery(query, [status, Number(limit) || 50]);
  }

  static async review(reportId, { status, resolutionNotes = '', reviewedBy }) {
    await executeQuery(
      `UPDATE station_reports SET status = ?, resolution_notes = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?`,
      [status, resolutionNotes, reviewedBy, reportId]
    );
    return { id: reportId, status, resolution_notes: resolutionNotes };
  }
}

module.exports = StationReport;
