// services/loggerService.js
class LoggerService {
  constructor() {
    this.isDevelopment = import.meta.env.DEV;
    this.logs = [];
    this.maxLogs = 1000; // Keep last 1000 logs in memory
  }

  // Format log entry
  formatLog(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      data,
      url: window.location.href,
      userAgent: navigator.userAgent
    };
    
    // Add to memory logs
    this.logs.push(logEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift(); // Remove oldest log
    }
    
    return logEntry;
  }

  // Console logging with emojis
  info(message, data = null) {
    const logEntry = this.formatLog('INFO', message, data);
    console.log(`ℹ️ ${message}`, data || '');
    this.sendToServer('info', logEntry);
  }

  error(message, error = null) {
    const errorData = error ? {
      message: error.message,
      stack: error.stack,
      name: error.name
    } : null;
    
    const logEntry = this.formatLog('ERROR', message, errorData);
    console.error(`❌ ${message}`, error || '');
    this.sendToServer('error', logEntry);
  }

  warn(message, data = null) {
    const logEntry = this.formatLog('WARN', message, data);
    console.warn(`⚠️ ${message}`, data || '');
    this.sendToServer('warn', logEntry);
  }

  debug(message, data = null) {
    if (this.isDevelopment) {
      const logEntry = this.formatLog('DEBUG', message, data);
      console.log(`🐛 ${message}`, data || '');
      this.sendToServer('debug', logEntry);
    }
  }

  // User action logging
  userAction(action, details = null) {
    const logEntry = this.formatLog('USER_ACTION', action, {
      ...details,
      userId: this.getCurrentUserId(),
      sessionId: this.getSessionId()
    });
    
    console.log(`👤 USER: ${action}`, details || '');
    this.sendToServer('user_action', logEntry);
  }

  // Navigation logging
  navigation(from, to, method = 'navigate') {
    const logEntry = this.formatLog('NAVIGATION', `${method}: ${from} → ${to}`, {
      from,
      to,
      method,
      userId: this.getCurrentUserId()
    });
    
    console.log(`🧭 NAV: ${from} → ${to}`);
    this.sendToServer('navigation', logEntry);
  }

  // API call logging
  apiCall(method, endpoint, status, responseTime, data = null) {
    const logEntry = this.formatLog('API_CALL', `${method} ${endpoint}`, {
      method,
      endpoint,
      status,
      responseTime,
      userId: this.getCurrentUserId(),
      ...data
    });
    
    const emoji = status < 400 ? '✅' : '❌';
    console.log(`${emoji} API: ${method} ${endpoint} - ${status} (${responseTime}ms)`);
    this.sendToServer('api_call', logEntry);
  }

  // Performance logging
  performance(operation, duration, details = null) {
    const logEntry = this.formatLog('PERFORMANCE', `${operation} took ${duration}ms`, {
      operation,
      duration,
      ...details
    });
    
    console.log(`⚡ PERF: ${operation} took ${duration}ms`);
    
    // Only log slow operations to server
    if (duration > 1000) {
      this.sendToServer('performance', logEntry);
    }
  }

  // Authentication logging
  auth(action, success, details = null) {
    const logEntry = this.formatLog('AUTH', `${action}: ${success ? 'SUCCESS' : 'FAILED'}`, {
      action,
      success,
      userId: success ? this.getCurrentUserId() : null,
      ...details
    });
    
    const emoji = success ? '✅' : '❌';
    console.log(`${emoji} AUTH: ${action}`);
    this.sendToServer('auth', logEntry);
  }

  // Error boundary logging
  errorBoundary(error, errorInfo) {
    const logEntry = this.formatLog('ERROR_BOUNDARY', 'React Error Boundary caught an error', {
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name
      },
      errorInfo,
      userId: this.getCurrentUserId()
    });
    
    console.error('🚨 ERROR BOUNDARY:', error, errorInfo);
    this.sendToServer('error_boundary', logEntry);
  }

  // Get current user ID from localStorage or API service
  getCurrentUserId() {
    try {
      const token = localStorage.getItem('voltrek_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.userId;
      }
    } catch (error) {
      // Ignore token parsing errors
    }
    return null;
  }

  // Get or create session ID
  getSessionId() {
    let sessionId = sessionStorage.getItem('voltrek_session_id');
    if (!sessionId) {
      sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      sessionStorage.setItem('voltrek_session_id', sessionId);
    }
    return sessionId;
  }

  // Send logs to server (optional - for production monitoring)
  async sendToServer(type, logEntry) {
    // Only send important logs to server in production
    const importantTypes = ['error', 'error_boundary', 'auth', 'user_action'];
    
    if (!this.isDevelopment && !importantTypes.includes(type)) {
      return;
    }

    try {
      // In a real application, you might send logs to a logging service
      // For now, we'll just store them locally
      if (this.isDevelopment) {
        // Could send to backend logging endpoint
        // await fetch('/api/logs', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ type, ...logEntry })
        // });
      }
    } catch (error) {
      // Don't log errors from logging service to avoid infinite loops
      console.error('Failed to send log to server:', error);
    }
  }

  // Get recent logs (for debugging)
  getRecentLogs(count = 50) {
    return this.logs.slice(-count);
  }

  // Clear logs
  clearLogs() {
    this.logs = [];
    console.log('🧹 Logs cleared');
  }

  // Export logs (for debugging)
  exportLogs() {
    const logsData = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      userId: this.getCurrentUserId(),
      sessionId: this.getSessionId(),
      logs: this.logs
    };
    
    const blob = new Blob([JSON.stringify(logsData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voltrek-logs-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    this.info('Logs exported successfully');
  }
}

// Create singleton instance
const logger = new LoggerService();

// Global error handler
window.addEventListener('error', (event) => {
  logger.error('Global JavaScript error', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error
  });
});

// Global unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  logger.error('Unhandled promise rejection', {
    reason: event.reason,
    promise: event.promise
  });
});

// Log page load
logger.info('Application loaded', {
  url: window.location.href,
  referrer: document.referrer,
  timestamp: new Date().toISOString()
});

export default logger;