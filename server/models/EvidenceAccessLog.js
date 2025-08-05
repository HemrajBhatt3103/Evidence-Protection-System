const mongoose = require('mongoose');

const evidenceAccessLogSchema = new mongoose.Schema({
  evidence_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Evidence',
    required: true,
    index: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: ['viewed', 'modified', 'transferred', 'analyzed', 'downloaded', 'printed', 'entry', 'exit', 'movement'],
    index: true
  },
  log_type: {
    type: String,
    enum: ['forensic', 'evidence_room', 'movement', 'general'],
    default: 'general'
  },
  reason: {
    type: String,
    trim: true
  },
  previous_values: {
    type: mongoose.Schema.Types.Mixed
  },
  new_values: {
    type: mongoose.Schema.Types.Mixed
  },
  // Evidence Room specific fields
  item_count: {
    type: Number
  },
  size: {
    type: String
  },
  officer_taking: {
    name: String,
    id: String,
    badge_number: String
  },
  evidence_room_officer: {
    name: String,
    id: String,
    badge_number: String
  },
  // Movement specific fields
  source: {
    type: String
  },
  destination: {
    type: String
  },
  assigned_officer: {
    name: String,
    id: String,
    badge_number: String
  },
  ip_address: {
    type: String,
    index: true
  },
  user_agent: {
    type: String
  },
  session_id: {
    type: String,
    index: true
  },
  duration_seconds: {
    type: Number
  }
}, {
  timestamps: { createdAt: 'timestamp' }
});

// Indexes for performance
evidenceAccessLogSchema.index({ evidence_id: 1, timestamp: -1 });
evidenceAccessLogSchema.index({ user_id: 1, timestamp: -1 });
evidenceAccessLogSchema.index({ action: 1, timestamp: -1 });
evidenceAccessLogSchema.index({ evidence_id: 1, user_id: 1, timestamp: -1 });

// TTL index to automatically delete old access logs after 5 years
evidenceAccessLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 157680000 });

module.exports = mongoose.model('EvidenceAccessLog', evidenceAccessLogSchema);