const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');

// Import models
const User = require('../models/User');
const Evidence = require('../models/Evidence');
const AuditLog = require('../models/AuditLog');
const EvidenceAccessLog = require('../models/EvidenceAccessLog');

// MongoDB connection string - you can modify this for your MongoDB setup
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/evidence_protection_system';

async function initDatabase() {
  try {
    // Connect to MongoDB (removed deprecated options)
    await mongoose.connect(MONGODB_URI);

    logger.info('Connected to MongoDB database');

    // Create default admin user if it doesn't exist
    await createDefaultAdmin();

    // Create indexes
    await createIndexes();

    logger.info('Database initialization completed');
  } catch (error) {
    logger.error('Error initializing database:', error);
    process.exit(1);
  }
}

async function createDefaultAdmin() {
  try {
    const existingAdmin = await User.findOne({ username: 'admin' });
    
    if (!existingAdmin) {
      const adminPassword = await bcrypt.hash('admin123', 10);
      
      const adminUser = new User({
        username: 'admin',
        email: 'admin@evidence-system.local',
        password_hash: adminPassword,
        role: 'admin',
        full_name: 'System Administrator',
        department: 'IT Department',
        badge_number: 'ADMIN001'
      });

      await adminUser.save();
      logger.info('Default admin user created (username: admin, password: admin123)');
    } else {
      logger.info('Default admin user already exists');
    }
  } catch (error) {
    logger.error('Error creating default admin user:', error);
  }
}

async function createIndexes() {
  try {
    // Ensure all model indexes are created
    await User.createIndexes();
    await Evidence.createIndexes();
    await AuditLog.createIndexes();
    await EvidenceAccessLog.createIndexes();
    
    logger.info('Database indexes created successfully');
  } catch (error) {
    logger.error('Error creating indexes:', error);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed');
    process.exit(0);
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error);
    process.exit(1);
  }
});

// Connection event handlers
mongoose.connection.on('connected', () => {
  logger.info('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  logger.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  logger.warn('Mongoose disconnected from MongoDB');
});

module.exports = { 
  initDatabase,
  mongoose,
  User,
  Evidence,
  AuditLog,
  EvidenceAccessLog
};