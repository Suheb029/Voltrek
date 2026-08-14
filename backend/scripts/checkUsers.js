// scripts/checkUsers.js
const { executeQuery } = require('../config/database');

async function checkUsers() {
  try {
    console.log('🔍 Checking users in database...');
    
    const users = await executeQuery('SELECT id, email, first_name, last_name, created_at FROM users ORDER BY created_at DESC');
    
    if (users.length === 0) {
      console.log('❌ No users found in database');
    } else {
      console.log(`✅ Found ${users.length} users:`);
      users.forEach(user => {
        console.log(`  - ID: ${user.id}, Email: ${user.email}, Name: ${user.first_name} ${user.last_name}, Created: ${user.created_at}`);
      });
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking users:', error);
    process.exit(1);
  }
}

checkUsers();