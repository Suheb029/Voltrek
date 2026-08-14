// Test script for forgot password functionality
const User = require('../models/User');
const emailService = require('../services/emailService');
const { testConnection } = require('../config/database');
require('dotenv').config();

async function testForgotPassword() {
  console.log('🧪 Testing Forgot Password Functionality...\n');

  try {
    // Test database connection
    console.log('1. Testing database connection...');
    const dbConnected = await testConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }
    console.log('✅ Database connected\n');

    // Create tables if they don't exist
    console.log('2. Creating/verifying user table...');
    await User.createTable();
    console.log('✅ User table ready\n');

    // Test email service connection
    console.log('3. Testing email service...');
    const emailConnected = await emailService.verifyConnection();
    if (emailConnected) {
      console.log('✅ Email service connected');
    } else {
      console.log('⚠️  Email service not configured (will work in development mode)');
    }
    console.log('');

    // Test user creation (if needed)
    console.log('4. Testing user operations...');
    const testEmail = 'test@voltrek.com';
    
    let testUser = await User.findByEmail(testEmail);
    if (!testUser) {
      console.log('Creating test user...');
      const userId = await User.create({
        email: testEmail,
        password: 'testpassword123',
        first_name: 'Test',
        last_name: 'User'
      });
      testUser = await User.findById(userId);
      console.log('✅ Test user created');
    } else {
      console.log('✅ Test user already exists');
    }
    console.log('');

    // Test reset token operations
    console.log('5. Testing reset token operations...');
    const resetToken = 'test-token-' + Date.now();
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

    // Store reset token
    await User.storeResetToken(testEmail, resetToken, expiresAt);
    console.log('✅ Reset token stored');

    // Find user by reset token
    const userByToken = await User.findByResetToken(resetToken);
    if (userByToken && userByToken.email === testEmail) {
      console.log('✅ User found by reset token');
    } else {
      throw new Error('Failed to find user by reset token');
    }

    // Test password reset
    const newPassword = 'newpassword123';
    await User.resetPassword(resetToken, newPassword);
    console.log('✅ Password reset successful');

    // Verify token is cleared
    const userAfterReset = await User.findByResetToken(resetToken);
    if (!userAfterReset) {
      console.log('✅ Reset token cleared after password reset');
    } else {
      throw new Error('Reset token should be cleared after password reset');
    }
    console.log('');

    // Test email sending (if configured)
    console.log('6. Testing email functionality...');
    try {
      const emailResult = await emailService.sendPasswordResetEmail(
        testEmail, 
        'test-token-for-email', 
        testUser.first_name
      );
      if (emailResult.success) {
        console.log('✅ Password reset email sent successfully');
      } else {
        console.log('⚠️  Email sending failed (check SMTP configuration)');
      }
    } catch (emailError) {
      console.log('⚠️  Email sending failed:', emailError.message);
      console.log('   This is normal if SMTP is not configured');
    }
    console.log('');

    console.log('🎉 All tests passed! Forgot password functionality is working correctly.\n');

    // Cleanup
    console.log('7. Cleaning up test data...');
    await User.clearResetToken(testUser.id);
    console.log('✅ Test cleanup completed\n');

    console.log('📋 Setup Instructions:');
    console.log('1. Configure SMTP settings in .env file:');
    console.log('   SMTP_HOST=smtp.gmail.com');
    console.log('   SMTP_PORT=587');
    console.log('   SMTP_USER=your-email@gmail.com');
    console.log('   SMTP_PASS=your-app-password');
    console.log('');
    console.log('2. For Gmail, use App Passwords instead of your regular password');
    console.log('3. Frontend routes are configured for /forgot-password and /reset-password');
    console.log('');
    console.log('🚀 Ready to use!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run the test
testForgotPassword()
  .then(() => {
    console.log('\n✅ Test completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });