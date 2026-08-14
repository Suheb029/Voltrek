// middleware/logging.js
const logger = require('../utils/logger');

// API request logging middleware
const apiLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log incoming request
  logger.info(`Incoming ${req.method} request to ${req.path}`, {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user ? req.user.userId : null
  });

  // Override res.json to log response
  const originalJson = res.json;
  res.json = function(data) {
    const responseTime = Date.now() - startTime;
    
    // Log API response
    logger.api(req.method, req.path, res.statusCode, responseTime, req.user ? req.user.userId : null);
    
    // Log slow requests
    if (responseTime > 1000) {
      logger.performance(`Slow API request: ${req.method} ${req.path}`, responseTime, {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode
      });
    }
    
    return originalJson.call(this, data);
  };

  next();
};

// Error logging middleware
const errorLogger = (err, req, res, next) => {
  logger.error(`API Error on ${req.method} ${req.path}`, {
    error: err,
    method: req.method,
    path: req.path,
    body: req.body,
    params: req.params,
    query: req.query,
    userId: req.user ? req.user.userId : null
  });
  
  next(err);
};

// Security event logging
const securityLogger = {
  loginAttempt: (email, success, ip, userAgent) => {
    logger.security(`Login attempt for ${email}`, {
      email,
      success,
      ip,
      userAgent,
      timestamp: new Date().toISOString()
    });
  },

  registrationAttempt: (email, success, ip) => {
    logger.security(`Registration attempt for ${email}`, {
      email,
      success,
      ip,
      timestamp: new Date().toISOString()
    });
  },

  tokenValidation: (userId, success, reason = null) => {
    logger.security(`Token validation for user ${userId}`, {
      userId,
      success,
      reason,
      timestamp: new Date().toISOString()
    });
  },

  suspiciousActivity: (description, details) => {
    logger.security(`Suspicious activity: ${description}`, {
      ...details,
      timestamp: new Date().toISOString()
    });
  },

  passwordResetAttempt: (email, success, ip, reason = null) => {
    logger.security(`Password reset attempt for ${email || 'unknown'}`, {
      email,
      success,
      ip,
      reason,
      timestamp: new Date().toISOString()
    });
  }
};

module.exports = {
  apiLogger,
  errorLogger,
  securityLogger
};