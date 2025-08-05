const jwt = require('jsonwebtoken');
const { AuditLog } = require('../database/init');
const logger = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET || 'evidence-system-secret-key';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      logger.warn('Invalid token attempt', { ip: req.ip, userAgent: req.get('User-Agent') });
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      logger.warn('Unauthorized access attempt', { 
        userId: req.user.id, 
        role: req.user.role, 
        requiredRoles: roles,
        ip: req.ip 
      });
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

const logActivity = (action, resourceType) => {
  return async (req, res, next) => {
    try {
      const logData = {
        user_id: req.user ? req.user.id : null,
        action,
        resource_type: resourceType,
        resource_id: req.params.id || null,
        details: {
          method: req.method,
          url: req.originalUrl,
          body: req.method !== 'GET' ? req.body : null
        },
        ip_address: req.ip,
        user_agent: req.get('User-Agent'),
        session_id: req.sessionID || null
      };

      await AuditLog.create(logData);
    } catch (error) {
      logger.error('Failed to log activity:', error);
    }

    next();
  };
};

module.exports = { authenticateToken, authorizeRoles, logActivity, JWT_SECRET };