const logger = require('../utils/logger');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const userRole = req.user.role || 'user';
    if (!allowedRoles.includes(userRole)) {
      logger.security('RBAC_DENIED', {
        userId: req.user.userId,
        role: userRole,
        requiredRoles: allowedRoles,
        path: req.originalUrl
      });
      return res.status(403).json({
        error: 'Insufficient permissions',
        requiredRoles: allowedRoles
      });
    }
    next();
  };
}

module.exports = { requireRole };
