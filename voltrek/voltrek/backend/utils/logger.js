// utils/logger.js
const fs = require('fs');
const path = require('path');

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '../logs');
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  formatMessage(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...(data && { data })
    };
    return JSON.stringify(logEntry) + '\n';
  }

  writeToFile(filename, content) {
    const filePath = path.join(this.logDir, filename);
    fs.appendFileSync(filePath, content);
  }

  info(message, data = null) {
    const logMessage = this.formatMessage('INFO', message, data);
    console.log(`ℹ️  ${message}`, data ? data : '');
    this.writeToFile('app.log', logMessage);
  }

  error(message, error = null) {
    const errorData = error ? {
      message: error.message,
      stack: error.stack,
      code: error.code
    } : null;
    
    const logMessage = this.formatMessage('ERROR', message, errorData);
    console.error(`❌ ${message}`, error ? error : '');
    this.writeToFile('error.log', logMessage);
  }

  warn(message, data = null) {
    const logMessage = this.formatMessage('WARN', message, data);
    console.warn(`⚠️  ${message}`, data ? data : '');
    this.writeToFile('app.log', logMessage);
  }

  debug(message, data = null) {
    if (process.env.NODE_ENV === 'development') {
      const logMessage = this.formatMessage('DEBUG', message, data);
      console.log(`🐛 ${message}`, data ? data : '');
      this.writeToFile('debug.log', logMessage);
    }
  }

  auth(action, email, success = true, details = null) {
    const logMessage = this.formatMessage('AUTH', `${action}: ${email}`, {
      success,
      action,
      email,
      ...details
    });
    
    const emoji = success ? '✅' : '❌';
    console.log(`${emoji} AUTH: ${action} - ${email}`, details ? details : '');
    this.writeToFile('auth.log', logMessage);
  }

  api(method, endpoint, statusCode, responseTime, userId = null) {
    const logMessage = this.formatMessage('API', `${method} ${endpoint}`, {
      method,
      endpoint,
      statusCode,
      responseTime,
      userId
    });
    
    const emoji = statusCode < 400 ? '✅' : '❌';
    console.log(`${emoji} API: ${method} ${endpoint} - ${statusCode} (${responseTime}ms)`);
    this.writeToFile('api.log', logMessage);
  }

  database(operation, table, success = true, details = null) {
    const logMessage = this.formatMessage('DB', `${operation} on ${table}`, {
      operation,
      table,
      success,
      ...details
    });
    
    const emoji = success ? '✅' : '❌';
    console.log(`${emoji} DB: ${operation} on ${table}`, details ? details : '');
    this.writeToFile('database.log', logMessage);
  }

  user(action, userId, details = null) {
    const logMessage = this.formatMessage('USER', `${action} - User ${userId}`, {
      action,
      userId,
      ...details
    });
    
    console.log(`👤 USER: ${action} - User ${userId}`, details ? details : '');
    this.writeToFile('user.log', logMessage);
  }

  security(event, details = null) {
    const logMessage = this.formatMessage('SECURITY', event, details);
    console.log(`🔒 SECURITY: ${event}`, details ? details : '');
    this.writeToFile('security.log', logMessage);
  }

  performance(operation, duration, details = null) {
    const logMessage = this.formatMessage('PERFORMANCE', `${operation} took ${duration}ms`, {
      operation,
      duration,
      ...details
    });
    
    console.log(`⚡ PERFORMANCE: ${operation} took ${duration}ms`, details ? details : '');
    this.writeToFile('performance.log', logMessage);
  }
}

// Create singleton instance
const logger = new Logger();

module.exports = logger;