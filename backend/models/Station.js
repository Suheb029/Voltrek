// models/Station.js
const { executeQuery } = require('../config/database');

class Station {
  // Create stations table
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS stations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        external_id VARCHAR(100) UNIQUE,
        name VARCHAR(255) NOT NULL,
        address_line1 VARCHAR(255),
        address_line2 VARCHAR(255),
        town VARCHAR(100),
        state_province VARCHAR(100),
        postcode VARCHAR(20),
        country VARCHAR(100),
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        operator_name VARCHAR(255),
        usage_type VARCHAR(50),
        status VARCHAR(50) DEFAULT 'operational',
        total_connectors INT DEFAULT 0,
        available_connectors INT DEFAULT 0,
        amenities JSON,
        state VARCHAR(100),
        city VARCHAR(100),
        district VARCHAR(100),
        vehicle_compatibility JSON,
        opening_hours VARCHAR(255),
        pricing VARCHAR(255),
        source VARCHAR(50) DEFAULT 'manual',
        source_station_id VARCHAR(120),
        last_verified_at DATETIME NULL,
        data_confidence ENUM('high', 'medium', 'low') DEFAULT 'medium',
        live_status_source VARCHAR(50) DEFAULT 'unknown',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_location (latitude, longitude),
        INDEX idx_status (status),
        INDEX idx_operator (operator_name)
      )
    `;
    
    try {
      await executeQuery(query);
      const alterColumns = [
        'ADD COLUMN state VARCHAR(100)',
        'ADD COLUMN city VARCHAR(100)',
        'ADD COLUMN district VARCHAR(100)',
        'ADD COLUMN vehicle_compatibility JSON',
        'ADD COLUMN opening_hours VARCHAR(255)',
        'ADD COLUMN pricing VARCHAR(255)',
        "ADD COLUMN source VARCHAR(50) DEFAULT 'manual'",
        'ADD COLUMN source_station_id VARCHAR(120)',
        'ADD COLUMN last_verified_at DATETIME NULL',
        "ADD COLUMN data_confidence ENUM('high', 'medium', 'low') DEFAULT 'medium'",
        "ADD COLUMN live_status_source VARCHAR(50) DEFAULT 'unknown'"
      ];
      for (const colDef of alterColumns) {
        try {
          await executeQuery(`ALTER TABLE stations ${colDef}`);
        } catch (err) {
          if (err.code !== 'ER_DUP_FIELDNAME') throw err;
        }
      }
      try {
        await executeQuery('ALTER TABLE stations ADD UNIQUE KEY uniq_source_station (source, source_station_id)');
      } catch (err) {
        if (err.code !== 'ER_DUP_KEYNAME') throw err;
      }
      console.log('✅ Stations table created/verified');
    } catch (error) {
      console.error('❌ Error creating stations table:', error);
      throw error;
    }
  }

  // Insert or update station
  static async upsert(stationData) {
    const query = `
      INSERT INTO stations (
        external_id, name, address_line1, address_line2, town, 
        state_province, postcode, country, latitude, longitude,
        operator_name, usage_type, status, total_connectors, 
        available_connectors, amenities
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        address_line1 = VALUES(address_line1),
        address_line2 = VALUES(address_line2),
        town = VALUES(town),
        state_province = VALUES(state_province),
        postcode = VALUES(postcode),
        country = VALUES(country),
        latitude = VALUES(latitude),
        longitude = VALUES(longitude),
        operator_name = VALUES(operator_name),
        usage_type = VALUES(usage_type),
        status = VALUES(status),
        total_connectors = VALUES(total_connectors),
        available_connectors = VALUES(available_connectors),
        amenities = VALUES(amenities),
        updated_at = CURRENT_TIMESTAMP
    `;

    const params = [
      stationData.external_id,
      stationData.name,
      stationData.address_line1,
      stationData.address_line2,
      stationData.town,
      stationData.state_province,
      stationData.postcode,
      stationData.country,
      stationData.latitude,
      stationData.longitude,
      stationData.operator_name,
      stationData.usage_type,
      stationData.status,
      stationData.total_connectors,
      stationData.available_connectors,
      JSON.stringify(stationData.amenities || {})
    ];

    return await executeQuery(query, params);
  }

  // Find stations by location
  static async findByLocation(latitude, longitude, radius = 10) {
    const query = `
      SELECT *,
        (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * 
        cos(radians(longitude) - radians(?)) + sin(radians(?)) * 
        sin(radians(latitude)))) AS distance
      FROM stations
      HAVING distance < ?
      ORDER BY distance
      LIMIT 50
    `;
    
    return await executeQuery(query, [latitude, longitude, latitude, radius]);
  }

  // Find station by ID
  static async findById(id) {
    const query = 'SELECT * FROM stations WHERE id = ?';
    const results = await executeQuery(query, [id]);
    return results[0] || null;
  }

  // Find station by external ID
  static async findByExternalId(externalId) {
    const query = 'SELECT * FROM stations WHERE external_id = ?';
    const results = await executeQuery(query, [externalId]);
    return results[0] || null;
  }

  // Update station status
  static async updateStatus(id, status, availableConnectors) {
    const query = `
      UPDATE stations 
      SET status = ?, available_connectors = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    return await executeQuery(query, [status, availableConnectors, id]);
  }

  // Get all stations with pagination
  static async findAll(page = 1, limit = 50) {
    const offset = (page - 1) * limit;
    const query = `
      SELECT * FROM stations 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `;
    
    return await executeQuery(query, [limit, offset]);
  }

  // Search stations by name or location
  static async search(searchTerm, latitude = null, longitude = null) {
    const likePattern = `%${searchTerm}%`;
    const hasCoords = Boolean(latitude && longitude);

    let query = `
      SELECT *,
      ${hasCoords ? `
        (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * 
        cos(radians(longitude) - radians(?)) + sin(radians(?)) * 
        sin(radians(latitude)))) AS distance,
      ` : ''}
      (CASE WHEN name LIKE ? THEN 2 WHEN town LIKE ? THEN 1 ELSE 0 END) AS relevance
      FROM stations
      WHERE name LIKE ?
      OR town LIKE ?
      OR state_province LIKE ?
    `;

    const params = [];
    if (hasCoords) {
      params.push(latitude, longitude, latitude);
    }
    params.push(likePattern, likePattern, likePattern, likePattern, likePattern);

    query += hasCoords
      ? ' ORDER BY relevance DESC, distance ASC LIMIT 50'
      : ' ORDER BY relevance DESC LIMIT 50';

    return await executeQuery(query, params);
  }
}

module.exports = Station;