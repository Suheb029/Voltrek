// Migration script to add reset token columns to users table
const { executeQuery, testConnection } = require('../config/database');
require('dotenv').config();

async function addResetTokenColumns() {
  console.log('🔄 Adding reset token columns to users table...\n');

  try {
    // Test database connection
    console.log('1. Testing database connection...');
    const dbConnected = await testConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }
    console.log('✅ Database connected\n');

    // Check if columns already exist
    console.log('2. Checking existing table structure...');
    const checkQuery = `
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' 
      AND COLUMN_NAME IN ('reset_token', 'reset_token_expires')
    `;
    
    const existingColumns = await executeQuery(checkQuery, [process.env.DB_NAME]);
    const hasResetToken = existingColumns.some(col => col.COLUMN_NAME === 'reset_token');
    const hasResetTokenExpires = existingColumns.some(col => col.COLUMN_NAME === 'reset_token_expires');

    if (hasResetToken && hasResetTokenExpires) {
      console.log('✅ Reset token columns already exist\n');
      return;
    }

    // Add missing columns
    console.log('3. Adding missing columns...');
    
    if (!hasResetToken) {
      console.log('Adding reset_token column...');
      await executeQuery(`
        ALTER TABLE users 
        ADD COLUMN reset_token VARCHAR(255) NULL
      `);
      console.log('✅ reset_token column added');
    }

    if (!hasResetTokenExpires) {
      console.log('Adding reset_token_expires column...');
      await executeQuery(`
        ALTER TABLE users 
        ADD COLUMN reset_token_expires DATETIME NULL
      `);
      console.log('✅ reset_token_expires column added');
    }

    // Add index for reset_token
    console.log('4. Adding index for reset_token...');
    try {
      await executeQuery(`
        ALTER TABLE users 
        ADD INDEX idx_reset_token (reset_token)
      `);
      console.log('✅ Index added for reset_token');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('✅ Index already exists for reset_token');
      } else {
        throw error;
      }
    }

    console.log('\n🎉 Database migration completed successfully!');
    console.log('The users table now supports password reset functionality.\n');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run the migration
addResetTokenColumns()
  .then(() => {
    console.log('✅ Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });