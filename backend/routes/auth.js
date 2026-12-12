// routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const router = express.Router();
const User = require('../models/User');
const logger = require('../utils/logger');
const { securityLogger } = require('../middleware/logging');
const emailService = require('../services/emailService');

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return process.env.JWT_SECRET;
}

// Register new user
router.post('/register', async (req, res) => {
  const startTime = Date.now();
  const { email, password, first_name, last_name, phone, vehicle_model, vehicle_range } = req.body;
  
  try {
    logger.auth('REGISTRATION_ATTEMPT', email, true, { 
      ip: req.ip, 
      userAgent: req.get('User-Agent'),
      hasAllFields: !!(email && password && first_name && last_name)
    });
    
    // Validate required fields
    if (!email || !password || !first_name || !last_name) {
      logger.auth('REGISTRATION_FAILED', email || 'unknown', false, { 
        reason: 'Missing required fields',
        missingFields: {
          email: !email,
          password: !password,
          first_name: !first_name,
          last_name: !last_name
        }
      });
      
      return res.status(400).json({
        error: 'Missing required fields: email, password, first_name, last_name'
      });
    }

    // Check if user already exists
    logger.database('CHECK_USER_EXISTS', 'users', true, { email });
    const existingUser = await User.findByEmail(email);
    
    if (existingUser) {
      logger.auth('REGISTRATION_FAILED', email, false, { 
        reason: 'User already exists',
        existingUserId: existingUser.id
      });
      
      securityLogger.registrationAttempt(email, false, req.ip);
      
      return res.status(409).json({
        error: 'User with this email already exists'
      });
    }

    // Create new user
    logger.database('CREATE_USER', 'users', true, { email, first_name, last_name });
    const userId = await User.create({
      email,
      password,
      first_name,
      last_name,
      phone,
      vehicle_model,
      vehicle_range: vehicle_range ? parseInt(vehicle_range) : null
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId, email, role: 'user' },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const responseTime = Date.now() - startTime;
    logger.auth('REGISTRATION_SUCCESS', email, true, { 
      userId, 
      responseTime,
      vehicleInfo: !!(vehicle_model || vehicle_range)
    });
    
    logger.user('CREATED', userId, { email, first_name, last_name });
    securityLogger.registrationAttempt(email, true, req.ip);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        userId,
        email,
        first_name,
        last_name,
        token
      }
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Registration error', {
      error,
      email,
      responseTime,
      ip: req.ip
    });
    
    logger.auth('REGISTRATION_ERROR', email || 'unknown', false, { 
      error: error.message,
      responseTime
    });
    
    res.status(500).json({
      error: 'Failed to register user',
      message: error.message
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  const startTime = Date.now();
  const { email, password } = req.body;
  
  try {
    logger.auth('LOGIN_ATTEMPT', email || 'unknown', true, { 
      ip: req.ip, 
      userAgent: req.get('User-Agent'),
      hasCredentials: !!(email && password)
    });

    if (!email || !password) {
      logger.auth('LOGIN_FAILED', email || 'unknown', false, { 
        reason: 'Missing credentials',
        hasEmail: !!email,
        hasPassword: !!password
      });
      
      return res.status(400).json({
        error: 'Email and password are required'
      });
    }

    // Find user by email
    logger.database('FIND_USER_BY_EMAIL', 'users', true, { email });
    const user = await User.findByEmail(email);
    
    if (!user) {
      logger.auth('LOGIN_FAILED', email, false, { 
        reason: 'User not found'
      });
      
      securityLogger.loginAttempt(email, false, req.ip, req.get('User-Agent'));
      
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Verify password
    logger.debug('Verifying password for user', { userId: user.id, email });
    const isValidPassword = await User.verifyPassword(password, user.password);
    
    if (!isValidPassword) {
      logger.auth('LOGIN_FAILED', email, false, { 
        reason: 'Invalid password',
        userId: user.id
      });
      
      securityLogger.loginAttempt(email, false, req.ip, req.get('User-Agent'));
      
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Check if account is suspended
    if (user.status === 'suspended') {
      return res.status(403).json({
        error: 'Account suspended. Please contact support.'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role || 'user' },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const responseTime = Date.now() - startTime;
    logger.auth('LOGIN_SUCCESS', email, true, { 
      userId: user.id, 
      responseTime,
      lastLogin: user.updated_at
    });
    
    logger.user('LOGIN', user.id, { 
      email, 
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    securityLogger.loginAttempt(email, true, req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        userId: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        vehicle_model: user.vehicle_model,
        vehicle_range: user.vehicle_range,
        token
      }
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Login error', {
      error,
      email: email || 'unknown',
      responseTime,
      ip: req.ip
    });
    
    logger.auth('LOGIN_ERROR', email || 'unknown', false, { 
      error: error.message,
      responseTime
    });
    
    res.status(500).json({
      error: 'Failed to login',
      message: error.message
    });
  }
});

// Forgot password - send reset email
router.post('/forgot-password', async (req, res) => {
  const startTime = Date.now();
  const { email } = req.body;
  
  try {
    logger.auth('FORGOT_PASSWORD_REQUEST', email || 'unknown', true, { 
      ip: req.ip, 
      userAgent: req.get('User-Agent')
    });

    if (!email) {
      logger.auth('FORGOT_PASSWORD_FAILED', 'unknown', false, { 
        reason: 'Missing email'
      });
      
      return res.status(400).json({
        error: 'Email is required'
      });
    }

    // Find user by email
    logger.database('FIND_USER_FOR_RESET', 'users', true, { email });
    const user = await User.findByEmail(email);
    
    // Always return success to prevent email enumeration
    const responseTime = Date.now() - startTime;
    
    if (!user) {
      logger.auth('FORGOT_PASSWORD_USER_NOT_FOUND', email, false, { 
        responseTime
      });
      
      // Still return success to prevent email enumeration
      return res.json({
        success: true,
        message: 'If an account with that email exists, we have sent a password reset link.'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

    // Store reset token in database
    logger.database('STORE_RESET_TOKEN', 'users', true, { 
      userId: user.id,
      email,
      expiresAt
    });
    
    await User.storeResetToken(email, resetToken, expiresAt);

    // Send reset email
    try {
      await emailService.sendPasswordResetEmail(email, resetToken, user.first_name);
      
      logger.auth('FORGOT_PASSWORD_EMAIL_SENT', email, true, { 
        userId: user.id,
        responseTime,
        tokenExpiry: expiresAt
      });
      
      logger.user('PASSWORD_RESET_REQUESTED', user.id, { 
        email,
        ip: req.ip,
        tokenExpiry: expiresAt
      });
      
    } catch (emailError) {
      logger.error('Failed to send reset email', {
        email,
        userId: user.id,
        error: emailError.message
      });
      
      // In production, you might want to return an error here
      // For now, we'll continue and return success
    }

    res.json({
      success: true,
      message: 'If an account with that email exists, we have sent a password reset link.'
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Forgot password error', {
      error,
      email: email || 'unknown',
      responseTime,
      ip: req.ip
    });
    
    logger.auth('FORGOT_PASSWORD_ERROR', email || 'unknown', false, { 
      error: error.message,
      responseTime
    });
    
    res.status(500).json({
      error: 'Failed to process password reset request',
      message: error.message
    });
  }
});

// Reset password with token
router.post('/reset-password', async (req, res) => {
  const startTime = Date.now();
  const { token, password } = req.body;
  
  try {
    logger.auth('RESET_PASSWORD_ATTEMPT', 'token-based', true, { 
      ip: req.ip, 
      userAgent: req.get('User-Agent'),
      hasToken: !!token,
      hasPassword: !!password
    });

    if (!token || !password) {
      logger.auth('RESET_PASSWORD_FAILED', 'token-based', false, { 
        reason: 'Missing token or password',
        hasToken: !!token,
        hasPassword: !!password
      });
      
      return res.status(400).json({
        error: 'Reset token and new password are required'
      });
    }

    if (password.length < 6) {
      logger.auth('RESET_PASSWORD_FAILED', 'token-based', false, { 
        reason: 'Password too short'
      });
      
      return res.status(400).json({
        error: 'Password must be at least 6 characters long'
      });
    }

    // Find user by reset token
    logger.database('FIND_USER_BY_RESET_TOKEN', 'users', true, { 
      tokenPrefix: token.substring(0, 8)
    });
    
    const user = await User.findByResetToken(token);
    
    if (!user) {
      logger.auth('RESET_PASSWORD_FAILED', 'token-based', false, { 
        reason: 'Invalid or expired token',
        tokenPrefix: token.substring(0, 8)
      });
      
      securityLogger.passwordResetAttempt(null, false, req.ip, 'Invalid token');
      
      return res.status(400).json({
        error: 'Invalid or expired reset token'
      });
    }

    // Reset password and clear token
    logger.database('RESET_PASSWORD_WITH_TOKEN', 'users', true, { 
      userId: user.id,
      email: user.email
    });
    
    await User.resetPassword(token, password);

    const responseTime = Date.now() - startTime;
    logger.auth('RESET_PASSWORD_SUCCESS', user.email, true, { 
      userId: user.id,
      responseTime
    });
    
    logger.user('PASSWORD_RESET_COMPLETED', user.id, { 
      email: user.email,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    securityLogger.passwordResetAttempt(user.email, true, req.ip);

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now login with your new password.'
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Reset password error', {
      error,
      tokenPrefix: token ? token.substring(0, 8) : 'none',
      responseTime,
      ip: req.ip
    });
    
    logger.auth('RESET_PASSWORD_ERROR', 'token-based', false, { 
      error: error.message,
      responseTime
    });
    
    res.status(500).json({
      error: 'Failed to reset password',
      message: error.message
    });
  }
});

// Verify reset token (optional endpoint to check if token is valid)
router.get('/verify-reset-token/:token', async (req, res) => {
  const startTime = Date.now();
  const { token } = req.params;
  
  try {
    logger.auth('VERIFY_RESET_TOKEN', 'token-based', true, { 
      ip: req.ip,
      tokenPrefix: token.substring(0, 8)
    });

    const user = await User.findByResetToken(token);
    const responseTime = Date.now() - startTime;
    
    if (!user) {
      logger.auth('VERIFY_RESET_TOKEN_INVALID', 'token-based', false, { 
        tokenPrefix: token.substring(0, 8),
        responseTime
      });
      
      return res.status(400).json({
        valid: false,
        error: 'Invalid or expired reset token'
      });
    }

    logger.auth('VERIFY_RESET_TOKEN_VALID', user.email, true, { 
      userId: user.id,
      responseTime
    });

    res.json({
      valid: true,
      email: user.email,
      firstName: user.first_name
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Verify reset token error', {
      error,
      tokenPrefix: token ? token.substring(0, 8) : 'none',
      responseTime
    });
    
    res.status(500).json({
      valid: false,
      error: 'Failed to verify reset token'
    });
  }
});

// Get user profile (protected route)
router.get('/profile', authenticateToken, async (req, res) => {
  const startTime = Date.now();
  
  try {
    logger.user('PROFILE_ACCESS', req.user.userId, { 
      email: req.user.email,
      ip: req.ip
    });
    
    logger.database('FIND_USER_BY_ID', 'users', true, { userId: req.user.userId });
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      logger.error('Profile fetch failed - user not found', { 
        userId: req.user.userId,
        email: req.user.email
      });
      
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Remove password from response
    const { password, ...userProfile } = user;
    
    const responseTime = Date.now() - startTime;
    logger.user('PROFILE_FETCHED', req.user.userId, { 
      responseTime,
      hasVehicleInfo: !!(user.vehicle_model || user.vehicle_range)
    });

    res.json({
      success: true,
      data: {
        ...userProfile,
        preferred_connector_types: typeof user.preferred_connector_types === 'string'
          ? JSON.parse(user.preferred_connector_types)
          : user.preferred_connector_types
      }
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Profile fetch error', {
      error,
      userId: req.user.userId,
      responseTime
    });
    
    res.status(500).json({
      error: 'Failed to fetch profile',
      message: error.message
    });
  }
});

// Update user profile (protected route)
router.put('/profile', authenticateToken, async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { first_name, last_name, phone, vehicle_model, vehicle_range, preferred_connector_types } = req.body;
    
    logger.user('PROFILE_UPDATE_ATTEMPT', req.user.userId, { 
      fields: Object.keys(req.body),
      hasVehicleUpdate: !!(vehicle_model || vehicle_range),
      hasConnectorUpdate: !!preferred_connector_types
    });

    logger.database('UPDATE_USER_PROFILE', 'users', true, { 
      userId: req.user.userId,
      fields: Object.keys(req.body)
    });
    
    await User.updateProfile(req.user.userId, {
      first_name,
      last_name,
      phone,
      vehicle_model,
      vehicle_range: vehicle_range ? parseInt(vehicle_range) : null,
      preferred_connector_types
    });

    const responseTime = Date.now() - startTime;
    logger.user('PROFILE_UPDATED', req.user.userId, { 
      responseTime,
      updatedFields: Object.keys(req.body)
    });

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });

  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Profile update error', {
      error,
      userId: req.user.userId,
      requestBody: req.body,
      responseTime
    });
    
    res.status(500).json({
      error: 'Failed to update profile',
      message: error.message
    });
  }
});

// Export authenticateToken middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    logger.security('Missing auth token', { 
      path: req.path,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    return res.status(401).json({
      error: 'Access token required'
    });
  }

  jwt.verify(token, getJwtSecret(), (err, user) => {
    if (err) {
      logger.security('Invalid or expired token', { 
        error: err.message,
        path: req.path,
        ip: req.ip
      });
      
      securityLogger.tokenValidation(null, false, err.message);
      
      return res.status(403).json({
        error: 'Invalid or expired token'
      });
    }
    
    logger.debug('Token validated successfully', { 
      userId: user.userId,
      email: user.email
    });
    
    securityLogger.tokenValidation(user.userId, true);
    req.user = user;
    next();
  });
}

// Export middleware to be used in other routes
module.exports = {
  router,
  authenticateToken
};
