const { executeQuery } = require('../config/database');

// Create saved_routes table
async function createTable() {
  try {
    const query = `
      CREATE TABLE IF NOT EXISTS saved_routes (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        origin_name VARCHAR(255),
        origin_lat DECIMAL(10, 8),
        origin_lng DECIMAL(11, 8),
        destination_name VARCHAR(255),
        destination_lat DECIMAL(10, 8),
        destination_lng DECIMAL(11, 8),
        total_distance VARCHAR(50),
        total_time VARCHAR(50),
        stops_json JSON,
        vehicle_model VARCHAR(100),
        vehicle_range INT,
        current_charge INT,
        route_geometry JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id),
        INDEX idx_created_at (created_at)
      )
    `;
    await executeQuery(query);
    // Safe non-destructive migration for existing tables
    const alterColumns = [
      'ADD COLUMN stops_json JSON',
      'ADD COLUMN vehicle_model VARCHAR(100)',
      'ADD COLUMN vehicle_range INT',
      'ADD COLUMN current_charge INT',
      'ADD COLUMN route_geometry JSON'
    ];
    for (const colDef of alterColumns) {
      try {
        await executeQuery(`ALTER TABLE saved_routes ${colDef}`);
      } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') {
          throw err;
        }
      }
    }
    console.log('✅ Saved routes table created/verified');
  } catch (error) {
    console.error('Error creating saved_routes table:', error);
    throw error;
  }
}

// Save a new route
async function saveRoute(routeData) {
  try {
    const {
      userId,
      name,
      origin,
      destination,
      stops,
      totalDistance,
      totalTime,
      vehicleModel,
      vehicleRange,
      currentCharge,
      route
    } = routeData;

    const query = `
      INSERT INTO saved_routes (
        user_id, name, origin_name, origin_lat, origin_lng,
        destination_name, destination_lat, destination_lng,
        total_distance, total_time,
        stops_json, vehicle_model, vehicle_range, current_charge, route_geometry
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      userId,
      name,
      origin?.name || null,
      origin?.lat || null,
      origin?.lng || null,
      destination?.name || null,
      destination?.lat || null,
      destination?.lng || null,
      totalDistance || null,
      totalTime || null,
      stops ? JSON.stringify(stops) : null,
      vehicleModel || null,
      vehicleRange ?? null,
      currentCharge ?? null,
      route ? JSON.stringify(route) : null
    ];

    const result = await executeQuery(query, params);
    return { id: result.insertId, ...routeData };
  } catch (error) {
    console.error('Error saving route:', error);
    throw error;
  }
}

// Get all saved routes for a user
async function getSavedRoutes(userId) {
  try {
    const query = `
      SELECT id, name, origin_name, destination_name, 
             total_distance, total_time, created_at
      FROM saved_routes
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;
    const routes = await executeQuery(query, [userId]);
    return routes;
  } catch (error) {
    console.error('Error fetching saved routes:', error);
    throw error;
  }
}

// Get single saved route
async function getSavedRoute(routeId, userId) {
  try {
    const query = `
      SELECT * FROM saved_routes
      WHERE id = ? AND user_id = ?
    `;
    const routes = await executeQuery(query, [routeId, userId]);
    return routes[0] || null;
  } catch (error) {
    console.error('Error fetching route:', error);
    throw error;
  }
}

// Delete saved route
async function deleteSavedRoute(routeId, userId) {
  try {
    const query = `
      DELETE FROM saved_routes
      WHERE id = ? AND user_id = ?
    `;
    const result = await executeQuery(query, [routeId, userId]);
    return result.affectedRows > 0;
  } catch (error) {
    console.error('Error deleting route:', error);
    throw error;
  }
}

// Update saved route name
async function updateRouteName(routeId, userId, name) {
  try {
    const query = `
      UPDATE saved_routes
      SET name = ?
      WHERE id = ? AND user_id = ?
    `;
    const result = await executeQuery(query, [name, routeId, userId]);
    return result.affectedRows > 0;
  } catch (error) {
    console.error('Error updating route:', error);
    throw error;
  }
}

module.exports = {
  createTable,
  saveRoute,
  getSavedRoutes,
  getSavedRoute,
  deleteSavedRoute,
  updateRouteName
};