// models/User.js
const { executeQuery } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // Create users table
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        phone VARCHAR(20),
        vehicle_model VARCHAR(100),
        vehicle_range INT,
        preferred_connector_types JSON,
        role ENUM('user', 'operator', 'admin') DEFAULT 'user',
        status ENUM('active', 'suspended') DEFAULT 'active',
        reset_token VARCHAR(255),
        reset_token_expires DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_reset_token (reset_token)
      )
    `;
    
    try {
      await executeQuery(query);
      const alterColumns = [
        "ADD COLUMN role ENUM('user', 'operator', 'admin') DEFAULT 'user'",
        "ADD COLUMN status ENUM('active', 'suspended') DEFAULT 'active'"
      ];
      for (const colDef of alterColumns) {
        try {
          await executeQuery(`ALTER TABLE users ${colDef}`);
        } catch (err) {
          if (err.code !== 'ER_DUP_FIELDNAME') throw err;
        }
      }
      console.log('✅ Users table created/verified');
    } catch (error) {
      console.error('❌ Error creating users table:', error);
      throw error;
    }
  }

  // Create new user
  static async create(userData) {
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    const query = `
      INSERT INTO users (
        email, password, first_name, last_name, phone,
        vehicle_model, vehicle_range, preferred_connector_types
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      userData.email,
      hashedPassword,
      userData.first_name,
      userData.last_name,
      userData.phone || null,
      userData.vehicle_model || null,
      userData.vehicle_range || null,
      JSON.stringify(userData.preferred_connector_types || [])
    ];

    const result = await executeQuery(query, params);
    return result.insertId;
  }

  // Find user by email
  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = ?';
    const results = await executeQuery(query, [email]);
    return results[0] || null;
  }

  // Find user by ID
  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = ?';
    const results = await executeQuery(query, [id]);
    return results[0] || null;
  }

  // Verify password
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  // Update user profile
  static async updateProfile(id, updateData) {
    const fields = [];
    const params = [];

    Object.keys(updateData).forEach(key => {
      if (key !== 'id' && key !== 'password' && updateData[key] !== undefined) {
        fields.push(`${key} = ?`);
        if (key === 'preferred_connector_types') {
          params.push(JSON.stringify(updateData[key]));
        } else {
          params.push(updateData[key]);
        }
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    params.push(id);
    const query = `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
    
    return await executeQuery(query, params);
  }

  // Update password
  static async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    const query = 'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
    
    return await executeQuery(query, [hashedPassword, id]);
  }

  // Store password reset token
  static async storeResetToken(email, token, expiresAt) {
    const query = `
      UPDATE users 
      SET reset_token = ?, reset_token_expires = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE email = ?
    `;
    
    return await executeQuery(query, [token, expiresAt, email]);
  }

  // Find user by reset token
  static async findByResetToken(token) {
    const query = `
      SELECT * FROM users 
      WHERE reset_token = ? AND reset_token_expires > NOW()
    `;
    const results = await executeQuery(query, [token]);
    return results[0] || null;
  }

  // Clear reset token
  static async clearResetToken(id) {
    const query = `
      UPDATE users 
      SET reset_token = NULL, reset_token_expires = NULL, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    
    return await executeQuery(query, [id]);
  }

  // Update password with token
  static async resetPassword(token, newPassword) {
    const user = await this.findByResetToken(token);
    if (!user) {
      throw new Error('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    const query = `
      UPDATE users 
      SET password = ?, reset_token = NULL, reset_token_expires = NULL, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    
    return await executeQuery(query, [hashedPassword, user.id]);
  }
}

module.exports = User;