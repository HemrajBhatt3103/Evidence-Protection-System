const mongoose = require('mongoose');

const evidenceSchema = new mongoose.Schema({
  case_number: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  evidence_number: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: ['physical', 'digital', 'biological', 'document', 'other'],
    index: true
  },
  location_found: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    required: true,
    enum: ['collected', 'stored', 'in_analysis', 'returned', 'destroyed'],
    default: 'collected',
    index: true
  },
  chain_of_custody: {
    type: String,
    trim: true
  },
  collected_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  investigating_officer: {
    name: String,
    id: String,
    badge_number: String
  },
  forensic_officer: {
    name: String,
    id: String,
    badge_number: String
  },
  date_collected: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  storage_location: {
    type: String,
    trim: true
  },
  item_count: {
    type: Number,
    default: 1
  },
  size: {
    type: String,
    trim: true
  },
  source: {
    type: String,
    trim: true
  },
  destination: {
    type: String,
    trim: true
  },
  assigned_officer: {
    name: String,
    id: String,
    badge_number: String
  },
  evidence_room_officer: {
    name: String,
    id: String,
    badge_number: String
  },
  notes: {
    type: String,
    trim: true
  },
  attachments: [{
    filename: String,
    path: String,
    mimetype: String,
    size: Number,
    uploaded_at: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    trim: true
  }],
  // Blockchain-like integrity fields
  hash: {
    type: String,
    index: true
  },
  previous_hash: {
    type: String
  },
  block_number: {
    type: Number,
    index: true
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Indexes for performance
evidenceSchema.index({ case_number: 1, evidence_number: 1 });
evidenceSchema.index({ collected_by: 1, date_collected: -1 });
evidenceSchema.index({ status: 1, created_at: -1 });
evidenceSchema.index({ type: 1, status: 1 });

// Text search index
evidenceSchema.index({
  evidence_number: 'text',
  description: 'text',
  case_number: 'text',
  notes: 'text'
});

module.exports = mongoose.model('Evidence', evidenceSchema);