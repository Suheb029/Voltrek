// models/Connector.js
const { executeQuery } = require('../config/database');

class Connector {
  // Create connectors table
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS connectors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        station_id INT NOT NULL,
        connector_type VARCHAR(50) NOT NULL,
        power_kw DECIMAL(6,2),
        current_type VARCHAR(20),
        status VARCHAR(50) DEFAULT 'available',
        connector_number INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
        INDEX idx_station (station_id),
        INDEX idx_type (connector_type),
        INDEX idx_status (status)
      )
    `;
    
    try {
      await executeQuery(query);
      console.log('✅ Connectors table created/verified');
    } catch (error) {
      console.error('❌ Error creating connectors table:', error);
      throw error;
    }
  }

  // Insert connector
  static async create(connectorData) {
    const query = `
      INSERT INTO connectors (
        station_id, connector_type, power_kw, current_type, 
        status, connector_number
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const params = [
      connectorData.station_id,
      connectorData.connector_type,
      connectorData.power_kw,
      connectorData.current_type,
      connectorData.status || 'available',
      connectorData.connector_number
    ];

    const result = await executeQuery(query, params);
    return result.insertId;
  }

  // Find connectors by station ID
  static async findByStationId(stationId) {
    const query = 'SELECT * FROM connectors WHERE station_id = ? ORDER BY connector_number';
    return await executeQuery(query, [stationId]);
  }

  // Update connector status
  static async updateStatus(id, status) {
    const query = 'UPDATE connectors SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
    return await executeQuery(query, [status, id]);
  }

  // Find available connectors by type
  static async findAvailableByType(stationId, connectorType) {
    const query = `
      SELECT * FROM connectors 
      WHERE station_id = ? AND connector_type = ? AND status = 'available'
      ORDER BY connector_number
    `;
    return await executeQuery(query, [stationId, connectorType]);
  }

  // Get connector statistics
  static async getStats(stationId) {
    const query = `
      SELECT 
        connector_type,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied,
        SUM(CASE WHEN status = 'faulted' THEN 1 ELSE 0 END) as faulted,
        AVG(power_kw) as avg_power
      FROM connectors 
      WHERE station_id = ?
      GROUP BY connector_type
    `;
    return await executeQuery(query, [stationId]);
  }
}

module.exports = Connector;