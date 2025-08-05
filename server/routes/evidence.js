const express = require('express');
const { Evidence, User, EvidenceAccessLog } = require('../database/init');
const { authenticateToken, authorizeRoles, logActivity } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Get all evidence (with role-based filtering)
router.get('/', authenticateToken, logActivity('view_evidence_list', 'evidence'), async (req, res) => {
  try {
    const evidence = await Evidence.find()
      .populate('collected_by', 'full_name badge_number')
      .sort({ created_at: -1 });

    // Transform the data to match the expected format
    const transformedEvidence = evidence.map(item => ({
      ...item.toObject(),
      collected_by_name: item.collected_by?.full_name || 'Unknown',
      collected_by_badge: item.collected_by?.badge_number || 'N/A'
    }));

    res.json(transformedEvidence);
  } catch (error) {
    logger.error('Database error fetching evidence:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single evidence item
router.get('/:id', authenticateToken, logActivity('view_evidence', 'evidence'), async (req, res) => {
  try {
    const evidence = await Evidence.findById(req.params.id)
      .populate('collected_by', 'full_name badge_number');

    if (!evidence) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    // Log evidence access
    await EvidenceAccessLog.create({
      evidence_id: req.params.id,
      user_id: req.user.id,
      action: 'viewed',
      reason: 'Evidence details accessed',
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    // Transform the data to match the expected format
    const transformedEvidence = {
      ...evidence.toObject(),
      collected_by_name: evidence.collected_by?.full_name || 'Unknown',
      collected_by_badge: evidence.collected_by?.badge_number || 'N/A'
    };

    res.json(transformedEvidence);
  } catch (error) {
    logger.error('Database error fetching evidence:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add new evidence (Police only)
router.post('/', authenticateToken, authorizeRoles('police', 'admin'), 
  logActivity('add_evidence', 'evidence'), async (req, res) => {
  try {
    const {
      case_number,
      evidence_number,
      description,
      type,
      location_found,
      date_collected,
      investigating_officer,
      forensic_officer,
      item_count,
      size,
      notes
    } = req.body;

    if (!case_number || !evidence_number || !description || !type || !date_collected) {
      return res.status(400).json({ 
        error: 'Case number, evidence number, description, type, and date collected are required' 
      });
    }

    // Check if evidence number already exists
    const existingEvidence = await Evidence.findOne({ evidence_number });
    if (existingEvidence) {
      return res.status(400).json({ error: 'Evidence number already exists' });
    }

    // Generate blockchain-like hash for integrity
    const crypto = require('crypto');
    const evidenceData = `${case_number}${evidence_number}${description}${Date.now()}`;
    const hash = crypto.createHash('sha256').update(evidenceData).digest('hex');

    // Get the last evidence for blockchain linking
    const lastEvidence = await Evidence.findOne().sort({ block_number: -1 });
    const blockNumber = lastEvidence ? lastEvidence.block_number + 1 : 1;
    const previousHash = lastEvidence ? lastEvidence.hash : '0';

    const newEvidence = new Evidence({
      case_number,
      evidence_number,
      description,
      type,
      location_found,
      date_collected,
      collected_by: req.user.id,
      investigating_officer,
      forensic_officer,
      item_count: item_count || 1,
      size,
      notes,
      status: 'collected',
      hash,
      previous_hash: previousHash,
      block_number: blockNumber
    });

    const savedEvidence = await newEvidence.save();

    // Log evidence access
    await EvidenceAccessLog.create({
      evidence_id: savedEvidence._id,
      user_id: req.user.id,
      action: 'modified',
      log_type: 'forensic',
      reason: 'Evidence item created',
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    logger.info('Evidence added successfully:', { evidenceId: savedEvidence._id, userId: req.user.id });
    res.status(201).json({ id: savedEvidence._id, message: 'Evidence added successfully' });
  } catch (error) {
    logger.error('Database error adding evidence:', error);
    res.status(500).json({ error: 'Failed to add evidence' });
  }
});

// Update evidence status (Evidence Room staff, Forensic staff, Admin)
router.put('/:id/status', authenticateToken, 
  authorizeRoles('evidence_room', 'forensic_staff', 'admin'),
  logActivity('update_evidence_status', 'evidence'), async (req, res) => {
  try {
    const { status, storage_location, notes } = req.body;
    
    const validStatuses = ['collected', 'stored', 'in_analysis', 'returned', 'destroyed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Valid status required' });
    }

    const evidence = await Evidence.findById(req.params.id);
    if (!evidence) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    // Store previous values for audit
    const previousValues = {
      status: evidence.status,
      storage_location: evidence.storage_location,
      notes: evidence.notes
    };

    // Update evidence
    evidence.status = status;
    if (storage_location !== undefined) evidence.storage_location = storage_location;
    if (notes !== undefined) evidence.notes = notes;
    
    await evidence.save();

    // Log evidence access
    await EvidenceAccessLog.create({
      evidence_id: req.params.id,
      user_id: req.user.id,
      action: 'modified',
      reason: `Status updated to ${status}`,
      previous_values: previousValues,
      new_values: { status, storage_location, notes },
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    logger.info('Evidence status updated:', { evidenceId: req.params.id, status, userId: req.user.id });
    res.json({ message: 'Evidence status updated successfully' });
  } catch (error) {
    logger.error('Database error updating evidence status:', error);
    res.status(500).json({ error: 'Failed to update evidence status' });
  }
});

// Evidence Room: Add entry/exit log
router.post('/:id/room-log', authenticateToken, authorizeRoles('evidence_room', 'admin'),
  logActivity('evidence_room_log', 'evidence'), async (req, res) => {
  try {
    const {
      action, // 'entry' or 'exit'
      item_count,
      size,
      details,
      officer_taking,
      evidence_room_officer,
      reason
    } = req.body;

    if (!action || !['entry', 'exit'].includes(action)) {
      return res.status(400).json({ error: 'Action must be either "entry" or "exit"' });
    }

    // Log evidence room activity
    await EvidenceAccessLog.create({
      evidence_id: req.params.id,
      user_id: req.user.id,
      action,
      log_type: 'evidence_room',
      reason,
      item_count,
      size,
      officer_taking,
      evidence_room_officer,
      new_values: { action, item_count, size, details },
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    // Update evidence storage location if provided
    if (action === 'entry' && req.body.storage_location) {
      await Evidence.findByIdAndUpdate(req.params.id, {
        storage_location: req.body.storage_location,
        status: 'stored'
      });
    }

    logger.info('Evidence room log added:', { evidenceId: req.params.id, action, userId: req.user.id });
    res.json({ message: `Evidence ${action} log added successfully` });
  } catch (error) {
    logger.error('Database error adding evidence room log:', error);
    res.status(500).json({ error: 'Failed to add evidence room log' });
  }
});

// Police: Add movement log
router.post('/:id/movement-log', authenticateToken, authorizeRoles('police', 'admin'),
  logActivity('evidence_movement_log', 'evidence'), async (req, res) => {
  try {
    const {
      source,
      destination,
      item_count,
      size,
      details,
      assigned_officer,
      reason
    } = req.body;

    if (!source || !destination) {
      return res.status(400).json({ error: 'Source and destination are required' });
    }

    // Log evidence movement
    await EvidenceAccessLog.create({
      evidence_id: req.params.id,
      user_id: req.user.id,
      action: 'movement',
      log_type: 'movement',
      reason,
      source,
      destination,
      item_count,
      size,
      assigned_officer,
      new_values: { source, destination, item_count, size, details },
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    logger.info('Evidence movement log added:', { evidenceId: req.params.id, userId: req.user.id });
    res.json({ message: 'Evidence movement log added successfully' });
  } catch (error) {
    logger.error('Database error adding movement log:', error);
    res.status(500).json({ error: 'Failed to add movement log' });
  }
});

// Forensic: Update evidence with forensic details
router.put('/:id/forensic', authenticateToken, authorizeRoles('forensic_staff', 'admin'),
  logActivity('update_forensic_evidence', 'evidence'), async (req, res) => {
  try {
    const {
      investigating_officer,
      forensic_officer,
      notes,
      status
    } = req.body;

    const evidence = await Evidence.findById(req.params.id);
    if (!evidence) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    const previousValues = {
      investigating_officer: evidence.investigating_officer,
      forensic_officer: evidence.forensic_officer,
      notes: evidence.notes,
      status: evidence.status
    };

    // Update evidence
    if (investigating_officer) evidence.investigating_officer = investigating_officer;
    if (forensic_officer) evidence.forensic_officer = forensic_officer;
    if (notes) evidence.notes = notes;
    if (status) evidence.status = status;

    await evidence.save();

    // Log forensic activity
    await EvidenceAccessLog.create({
      evidence_id: req.params.id,
      user_id: req.user.id,
      action: 'analyzed',
      log_type: 'forensic',
      reason: 'Forensic analysis update',
      previous_values: previousValues,
      new_values: { investigating_officer, forensic_officer, notes, status },
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    logger.info('Forensic evidence updated:', { evidenceId: req.params.id, userId: req.user.id });
    res.json({ message: 'Evidence updated successfully' });
  } catch (error) {
    logger.error('Database error updating forensic evidence:', error);
    res.status(500).json({ error: 'Failed to update evidence' });
  }
});

// Search evidence by ID (all authenticated users)
router.get('/search/:evidence_number', authenticateToken, async (req, res) => {
  try {
    const evidence = await Evidence.findOne({ evidence_number: req.params.evidence_number })
      .populate('collected_by', 'full_name badge_number');

    if (!evidence) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    // Log evidence search
    await EvidenceAccessLog.create({
      evidence_id: evidence._id,
      user_id: req.user.id,
      action: 'viewed',
      reason: 'Evidence search by ID',
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    });

    // Transform the data to match the expected format
    const transformedEvidence = {
      ...evidence.toObject(),
      collected_by_name: evidence.collected_by?.full_name || 'Unknown',
      collected_by_badge: evidence.collected_by?.badge_number || 'N/A'
    };

    res.json(transformedEvidence);
  } catch (error) {
    logger.error('Database error searching evidence:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get evidence access history
router.get('/:id/access-log', authenticateToken, 
  authorizeRoles('admin', 'evidence_room'), async (req, res) => {
  try {
    const logs = await EvidenceAccessLog.find({ evidence_id: req.params.id })
      .populate('user_id', 'full_name badge_number role')
      .sort({ timestamp: -1 });

    // Transform the data to match expected format
    const transformedLogs = logs.map(log => ({
      ...log.toObject(),
      full_name: log.user_id?.full_name || 'Unknown',
      badge_number: log.user_id?.badge_number || 'N/A',
      role: log.user_id?.role || 'Unknown'
    }));

    res.json(transformedLogs);
  } catch (error) {
    logger.error('Database error fetching evidence access log:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin: Check blockchain integrity
router.get('/blockchain/verify', authenticateToken, authorizeRoles('admin'),
  async (req, res) => {
  try {
    const evidenceChain = await Evidence.find().sort({ block_number: 1 });
    const brokenLinks = [];

    for (let i = 1; i < evidenceChain.length; i++) {
      const current = evidenceChain[i];
      const previous = evidenceChain[i - 1];

      if (current.previous_hash !== previous.hash) {
        brokenLinks.push({
          evidence_id: current._id,
          evidence_number: current.evidence_number,
          block_number: current.block_number,
          expected_hash: previous.hash,
          actual_hash: current.previous_hash
        });
      }
    }

    res.json({
      total_blocks: evidenceChain.length,
      integrity_status: brokenLinks.length === 0 ? 'INTACT' : 'COMPROMISED',
      broken_links: brokenLinks
    });
  } catch (error) {
    logger.error('Database error verifying blockchain:', error);
    res.status(500).json({ error: 'Failed to verify blockchain integrity' });
  }
});

module.exports = router;