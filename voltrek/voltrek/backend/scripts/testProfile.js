// scripts/testProfile.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function testProfile() {
  try {
    console.log('🧪 Testing profile functionality...');
    
    // Test finding user by ID
    const user = await User.findById(1);
    if (user) {
      console.log('✅ User found:', {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name
      });
      
      // Test JWT token creation
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '7d' }
      );
      
      console.log('✅ JWT token created successfully');
      console.log('Token length:', token.length);
      
      // Test token verification
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      console.log('✅ JWT token verified:', {
        userId: decoded.userId,
        email: decoded.email
      });
      
    } else {
      console.log('❌ User not found');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Profile test failed:', error);
    process.exit(1);
  }
}

testProfile();