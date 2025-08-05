const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  evidence_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Evidence',
    index: true
  },
  action: {
    type: String,
    required: true,
    index: true
  },
  resource_type: {
    type: String,
    required: true,
    enum: ['auth', 'evidence', 'users', 'logs', 'system'],
    index: true
  },
  resource_id: {
    type: String,
    index: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed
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
  success: {
    type: Boolean,
    default: true,
    index: true
  },
  error_message: {
    type: String
  }
}, {
  timestamps: { createdAt: 'timestamp' }
});

// Indexes for performance and queries
auditLogSchema.index({ user_id: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ resource_type: 1, timestamp: -1 });
auditLogSchema.index({ ip_address: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

// TTL index to automatically delete old logs after 2 years
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 63072000 });

module.exports = mongoose.model('AuditLog', auditLogSchema);