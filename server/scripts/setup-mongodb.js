const { MongoClient } = require('mongodb');
const logger = require('../utils/logger');

// MongoDB connection configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = 'evidence_protection_system';

async function setupMongoDB() {
  let client;
  
  try {
    // Connect to MongoDB
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    
    console.log('✅ Connected to MongoDB server');
    
    // Get database
    const db = client.db(DB_NAME);
    
    // Create collections with validation
    await createCollections(db);
    
    // Create indexes
    await createIndexes(db);
    
    console.log('✅ MongoDB setup completed successfully!');
    console.log(`📊 Database: ${DB_NAME}`);
    console.log(`🔗 Connection: ${MONGODB_URI}`);
    
  } catch (error) {
    console.error('❌ MongoDB setup failed:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

async function createCollections(db) {
  console.log('📝 Creating collections...');
  
  // Users collection with validation
  try {
    await db.createCollection('users', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['username', 'email', 'password_hash', 'role', 'full_name'],
          properties: {
            username: {
              bsonType: 'string',
              minLength: 3,
              maxLength: 50
            },
            email: {
              bsonType: 'string',
              pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$'
            },
            password_hash: {
              bsonType: 'string',
              minLength: 6
            },
            role: {
              bsonType: 'string',
              enum: ['police', 'evidence_room', 'forensic_staff', 'admin']
            },
            full_name: {
              bsonType: 'string',
              minLength: 1
            },
            is_active: {
              bsonType: 'bool'
            }
          }
        }
      }
    });
    console.log('  ✅ Users collection created');
  } catch (error) {
    if (error.code !== 48) { // Collection already exists
      throw error;
    }
    console.log('  ℹ️  Users collection already exists');
  }

  // Evidence collection
  try {
    await db.createCollection('evidences', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['case_number', 'evidence_number', 'description', 'type', 'collected_by'],
          properties: {
            case_number: {
              bsonType: 'string',
              minLength: 1
            },
            evidence_number: {
              bsonType: 'string',
              minLength: 1
            },
            description: {
              bsonType: 'string',
              minLength: 1
            },
            type: {
              bsonType: 'string',
              enum: ['physical', 'digital', 'biological', 'document', 'other']
            },
            status: {
              bsonType: 'string',
              enum: ['collected', 'stored', 'in_analysis', 'returned', 'destroyed']
            }
          }
        }
      }
    });
    console.log('  ✅ Evidence collection created');
  } catch (error) {
    if (error.code !== 48) {
      throw error;
    }
    console.log('  ℹ️  Evidence collection already exists');
  }

  // Audit logs collection
  try {
    await db.createCollection('auditlogs');
    console.log('  ✅ Audit logs collection created');
  } catch (error) {
    if (error.code !== 48) {
      throw error;
    }
    console.log('  ℹ️  Audit logs collection already exists');
  }

  // Evidence access logs collection
  try {
    await db.createCollection('evidenceaccesslogs');
    console.log('  ✅ Evidence access logs collection created');
  } catch (error) {
    if (error.code !== 48) {
      throw error;
    }
    console.log('  ℹ️  Evidence access logs collection already exists');
  }
}

async function createIndexes(db) {
  console.log('🔍 Creating indexes...');
  
  // Users indexes
  await db.collection('users').createIndexes([
    { key: { username: 1 }, unique: true },
    { key: { email: 1 }, unique: true },
    { key: { role: 1 } },
    { key: { is_active: 1 } },
    { key: { badge_number: 1 }, sparse: true }
  ]);
  console.log('  ✅ Users indexes created');

  // Evidence indexes
  await db.collection('evidences').createIndexes([
    { key: { evidence_number: 1 }, unique: true },
    { key: { case_number: 1 } },
    { key: { type: 1 } },
    { key: { status: 1 } },
    { key: { collected_by: 1 } },
    { key: { date_collected: -1 } },
    { key: { case_number: 1, evidence_number: 1 } },
    { key: { collected_by: 1, date_collected: -1 } },
    { key: { status: 1, createdAt: -1 } },
    { key: { type: 1, status: 1 } },
    // Text search index
    { 
      key: { 
        evidence_number: 'text', 
        description: 'text', 
        case_number: 'text', 
        notes: 'text' 
      } 
    }
  ]);
  console.log('  ✅ Evidence indexes created');

  // Audit logs indexes
  await db.collection('auditlogs').createIndexes([
    { key: { user_id: 1, timestamp: -1 } },
    { key: { action: 1, timestamp: -1 } },
    { key: { resource_type: 1, timestamp: -1 } },
    { key: { ip_address: 1, timestamp: -1 } },
    { key: { timestamp: -1 } },
    // TTL index - delete logs after 2 years
    { key: { timestamp: 1 }, expireAfterSeconds: 63072000 }
  ]);
  console.log('  ✅ Audit logs indexes created');

  // Evidence access logs indexes
  await db.collection('evidenceaccesslogs').createIndexes([
    { key: { evidence_id: 1, timestamp: -1 } },
    { key: { user_id: 1, timestamp: -1 } },
    { key: { action: 1, timestamp: -1 } },
    { key: { evidence_id: 1, user_id: 1, timestamp: -1 } },
    // TTL index - delete access logs after 5 years
    { key: { timestamp: 1 }, expireAfterSeconds: 157680000 }
  ]);
  console.log('  ✅ Evidence access logs indexes created');
}

// Run setup if called directly
if (require.main === module) {
  setupMongoDB();
}

module.exports = { setupMongoDB };