const express = require('express');
const { AuditLog, EvidenceAccessLog, Evidence, User } = require('../database/init');
const { authenticateToken, authorizeRoles, logActivity } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Get audit logs (Admin and Police only) - with logging
router.get('/audit', authenticateToken, authorizeRoles('admin', 'police'), 
  logActivity('view_audit_logs', 'logs'), async (req, res) => {
  try {
    const { page = 1, limit = 50, user_id, action, resource_type, start_date, end_date } = req.query;
    
    // Build query filter
    const filter = {};
    
    if (user_id) filter.user_id = user_id;
    if (action) filter.action = new RegExp(action, 'i');
    if (resource_type) filter.resource_type = resource_type;
    if (start_date) filter.timestamp = { $gte: new Date(start_date) };
    if (end_date) {
      if (filter.timestamp) {
        filter.timestamp.$lte = new Date(end_date);
      } else {
        filter.timestamp = { $lte: new Date(end_date) };
      }
    }

    const skip = (page - 1) * limit;
    
    // Get logs with pagination
    const logs = await AuditLog.find(filter)
      .populate('user_id', 'full_name badge_number role')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    // Get total count for pagination
    const total = await AuditLog.countDocuments(filter);

    // Transform the data to match expected format
    const transformedLogs = logs.map(log => ({
      ...log.toObject(),
      full_name: log.user_id?.full_name || 'Unknown',
      badge_number: log.user_id?.badge_number || 'N/A',
      role: log.user_id?.role || 'Unknown'
    }));

    res.json({
      logs: transformedLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Database error fetching audit logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get evidence access logs (Admin and Police only) - with logging
router.get('/evidence-access', authenticateToken, authorizeRoles('admin', 'police'),
  logActivity('view_evidence_access_logs', 'logs'), async (req, res) => {
  try {
    const { page = 1, limit = 50, evidence_id, user_id, action, start_date, end_date } = req.query;
    
    // Build query filter
    const filter = {};
    
    if (evidence_id) filter.evidence_id = evidence_id;
    if (user_id) filter.user_id = user_id;
    if (action) filter.action = action;
    if (start_date) filter.timestamp = { $gte: new Date(start_date) };
    if (end_date) {
      if (filter.timestamp) {
        filter.timestamp.$lte = new Date(end_date);
      } else {
        filter.timestamp = { $lte: new Date(end_date) };
      }
    }

    const skip = (page - 1) * limit;
    
    // Get logs with pagination
    const logs = await EvidenceAccessLog.find(filter)
      .populate('user_id', 'full_name badge_number role')
      .populate('evidence_id', 'evidence_number case_number')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    // Get total count for pagination
    const total = await EvidenceAccessLog.countDocuments(filter);

    // Transform the data to match expected format
    const transformedLogs = logs.map(log => ({
      ...log.toObject(),
      full_name: log.user_id?.full_name || 'Unknown',
      badge_number: log.user_id?.badge_number || 'N/A',
      role: log.user_id?.role || 'Unknown',
      evidence_number: log.evidence_id?.evidence_number || 'Unknown',
      case_number: log.evidence_id?.case_number || 'Unknown'
    }));

    res.json({
      logs: transformedLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Database error fetching evidence access logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get system statistics (Admin only)
router.get('/stats', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    // Get statistics using MongoDB aggregation
    const [
      totalEvidence,
      totalUsers,
      recentAuditLogs,
      evidenceByStatus,
      usersByRole
    ] = await Promise.all([
      Evidence.countDocuments(),
      User.countDocuments({ is_active: true }),
      AuditLog.countDocuments({ 
        timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } 
      }),
      Evidence.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { status: '$_id', count: 1, _id: 0 } }
      ]),
      User.aggregate([
        { $match: { is_active: true } },
        { $group: { _id: '$role', count: { $sum: 1 } } },
        { $project: { role: '$_id', count: 1, _id: 0 } }
      ])
    ]);

    res.json({
      totalEvidence,
      totalUsers,
      recentAuditLogs,
      evidenceByStatus,
      usersByRole
    });
  } catch (error) {
    logger.error('Database error fetching stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Refresh endpoints - these don't log to audit trail
router.get('/audit/refresh', authenticateToken, authorizeRoles('admin', 'police'), async (req, res) => {
  try {
    const { page = 1, limit = 50, user_id, action, resource_type, start_date, end_date } = req.query;
    
    // Build query filter
    const filter = {};
    
    if (user_id) filter.user_id = user_id;
    if (action) filter.action = new RegExp(action, 'i');
    if (resource_type) filter.resource_type = resource_type;
    if (start_date) filter.timestamp = { $gte: new Date(start_date) };
    if (end_date) {
      if (filter.timestamp) {
        filter.timestamp.$lte = new Date(end_date);
      } else {
        filter.timestamp = { $lte: new Date(end_date) };
      }
    }

    const skip = (page - 1) * limit;
    
    // Get logs with pagination
    const logs = await AuditLog.find(filter)
      .populate('user_id', 'full_name badge_number role')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    // Get total count for pagination
    const total = await AuditLog.countDocuments(filter);

    // Transform the data to match expected format
    const transformedLogs = logs.map(log => ({
      ...log.toObject(),
      full_name: log.user_id?.full_name || 'Unknown',
      badge_number: log.user_id?.badge_number || 'N/A',
      role: log.user_id?.role || 'Unknown'
    }));

    res.json({
      logs: transformedLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Database error fetching audit logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/evidence-access/refresh', authenticateToken, authorizeRoles('admin', 'police'), async (req, res) => {
  try {
    const { page = 1, limit = 50, evidence_id, user_id, action, start_date, end_date } = req.query;
    
    // Build query filter
    const filter = {};
    
    if (evidence_id) filter.evidence_id = evidence_id;
    if (user_id) filter.user_id = user_id;
    if (action) filter.action = action;
    if (start_date) filter.timestamp = { $gte: new Date(start_date) };
    if (end_date) {
      if (filter.timestamp) {
        filter.timestamp.$lte = new Date(end_date);
      } else {
        filter.timestamp = { $lte: new Date(end_date) };
      }
    }

    const skip = (page - 1) * limit;
    
    // Get logs with pagination
    const logs = await EvidenceAccessLog.find(filter)
      .populate('user_id', 'full_name badge_number role')
      .populate('evidence_id', 'evidence_number case_number')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    // Get total count for pagination
    const total = await EvidenceAccessLog.countDocuments(filter);

    // Transform the data to match expected format
    const transformedLogs = logs.map(log => ({
      ...log.toObject(),
      full_name: log.user_id?.full_name || 'Unknown',
      badge_number: log.user_id?.badge_number || 'N/A',
      role: log.user_id?.role || 'Unknown',
      evidence_number: log.evidence_id?.evidence_number || 'Unknown',
      case_number: log.evidence_id?.case_number || 'Unknown'
    }));

    res.json({
      logs: transformedLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Database error fetching evidence access logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;