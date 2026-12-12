const { executeQuery } = require('../config/database');

class StationReview {
  static async createTables() {
    await executeQuery(`
      CREATE TABLE IF NOT EXISTS station_reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        station_id INT NOT NULL,
        user_id INT NOT NULL,
        rating TINYINT NOT NULL,
        reliability_rating TINYINT NULL,
        speed_rating TINYINT NULL,
        accessibility_rating TINYINT NULL,
        location_rating TINYINT NULL,
        cleanliness_rating TINYINT NULL,
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_user_station (user_id, station_id),
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_station_rating (station_id, rating)
      )
    `);

    await executeQuery(`
      CREATE TABLE IF NOT EXISTS station_review_photos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        review_id INT NULL,
        station_id INT NOT NULL,
        user_id INT NOT NULL,
        photo_url VARCHAR(500) NOT NULL,
        moderation_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_station_mod (station_id, moderation_status)
      )
    `);

    await executeQuery(`
      CREATE TABLE IF NOT EXISTS station_checkins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        station_id INT NOT NULL,
        user_id INT NOT NULL,
        experience VARCHAR(100),
        duration_minutes INT NULL,
        energy_kwh DECIMAL(6, 2) NULL,
        photo_url VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_station_checkin (station_id, created_at)
      )
    `);
  }

  static async createReview(data) {
    const query = `
      INSERT INTO station_reviews (
        station_id, user_id, rating, reliability_rating, speed_rating,
        accessibility_rating, location_rating, cleanliness_rating, comment
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await executeQuery(query, [
      data.stationId,
      data.userId,
      data.rating,
      data.reliabilityRating ?? null,
      data.speedRating ?? null,
      data.accessibilityRating ?? null,
      data.locationRating ?? null,
      data.cleanlinessRating ?? null,
      data.comment || ''
    ]);
    return { id: result.insertId, ...data };
  }

  static async updateReview(reviewId, userId, { rating, comment }) {
    const result = await executeQuery(
      `UPDATE station_reviews SET rating = ?, comment = ? WHERE id = ? AND user_id = ?`,
      [rating, comment || '', reviewId, userId]
    );
    return result.affectedRows > 0;
  }

  static async deleteReview(reviewId, userId) {
    const result = await executeQuery(
      `DELETE FROM station_reviews WHERE id = ? AND user_id = ?`,
      [reviewId, userId]
    );
    return result.affectedRows > 0;
  }

  static async getByStation(stationId) {
    return executeQuery(
      `SELECT r.*, u.first_name, u.last_name
       FROM station_reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.station_id = ?
       ORDER BY r.created_at DESC
       LIMIT 50`,
      [stationId]
    );
  }

  static async createCheckin({ stationId, userId, experience = null, durationMinutes = null, energyKwh = null, photoUrl = null }) {
    const result = await executeQuery(
      `INSERT INTO station_checkins (station_id, user_id, experience, duration_minutes, energy_kwh, photo_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [stationId, userId, experience, durationMinutes, energyKwh, photoUrl]
    );
    return { id: result.insertId, station_id: stationId, user_id: userId };
  }

  static async getCheckinsByStation(stationId) {
    return executeQuery(
      `SELECT c.*, u.first_name, u.last_name
       FROM station_checkins c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.station_id = ?
       ORDER BY c.created_at DESC
       LIMIT 30`,
      [stationId]
    );
  }
}

module.exports = StationReview;
