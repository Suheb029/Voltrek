// server.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { testConnection } = require('./config/database');
const Station = require('./models/Station');
const User = require('./models/User');
const Connector = require('./models/Connector');
const SavedRoute = require('./models/SavedRoute');
const StationReport = require('./models/StationReport');
const StationReview = require('./models/StationReview');
const AdminAuditLog = require('./models/AdminAuditLog');
const logger = require('./utils/logger');
const { apiLogger, errorLogger } = require('./middleware/logging');
const { uploadDir } = require('./middleware/upload');

// Import routes
const stationRoutes = require('./routes/stations');
const { router: authRoutes } = require('./routes/auth');
const routeRoutes = require('./routes/routes');
const communityRoutes = require('./routes/community');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

// Logging middleware (before other middleware)
app.use(apiLogger);

// CORS middleware
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173', 
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static(uploadDir));

// Routes
app.use('/api/stations', stationRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const startTime = Date.now();
  
  try {
    logger.info('Health check requested', { ip: req.ip });
    
    const dbConnected = await testConnection();
    const responseTime = Date.now() - startTime;
    
    logger.performance('Health check', responseTime);
    
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      database: dbConnected ? 'Connected' : 'Disconnected',
      version: '1.0.0',
      uptime: process.uptime(),
      responseTime: `${responseTime}ms`
    });
  } catch (error) {
    const responseTime = Date.now() - startTime;
    logger.error('Health check failed', { error, responseTime });
    
    res.status(500).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      database: 'Disconnected',
      error: error.message,
      responseTime: `${responseTime}ms`
    });
  }
});

// Error handling middleware (after routes)
app.use(errorLogger);

app.use((err, req, res, next) => {
  const sanitizedBody = req.body && typeof req.body === 'object' ? { ...req.body } : req.body;
  if (sanitizedBody && typeof sanitizedBody === 'object') {
    for (const key of ['password', 'newPassword', 'token', 'resetToken']) {
      if (key in sanitizedBody) sanitizedBody[key] = '[REDACTED]';
    }
  }
  logger.error('Unhandled application error', {
    error: err,
    path: req.path,
    method: req.method,
    body: sanitizedBody,
    params: req.params,
    query: req.query
  });
  
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  logger.warn('Route not found', { 
    path: req.originalUrl,
    method: req.method,
    ip: req.ip
  });
  
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
});

// Initialize database and start server
async function startServer() {
  try {
    logger.info('Starting Voltrek API Server', { 
      port: PORT,
      nodeEnv: process.env.NODE_ENV || 'development'
    });
    
    // Test database connection
    const dbConnected = await testConnection();
    if (!dbConnected) {
      logger.error('Failed to connect to database');
      process.exit(1);
    }

    // Create tables
    await Station.createTable();
    await User.createTable();
    await Connector.createTable();
    await SavedRoute.createTable();

    // Start server
    app.listen(PORT, '0.0.0.0', () => {
      logger.info('Server started successfully', {
        port: PORT,
        apiUrl: `http://localhost:${PORT}/api`,
        healthCheck: `http://localhost:${PORT}/api/health`
      });
      
      console.log('🚀 Starting Voltrek API Server...');
      console.log('✅ Database connected successfully');
      console.log('✅ Stations table created/verified');
      console.log('✅ Users table created/verified');
      console.log('✅ Connectors table created/verified');
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`📍 API Base URL: http://localhost:${PORT}/api`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/api/health`);
      console.log('📝 Logging system active - check logs/ directory for detailed logs');
    });

  } catch (error) {
    logger.error('Failed to start server', { error });
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  console.log('🛑 SIGINT received, shutting down gracefully...');
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error });
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer();

module.exports = app;