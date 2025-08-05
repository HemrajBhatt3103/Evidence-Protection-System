const { MongoClient } = require('mongodb');

// MongoDB connection configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = 'evidence_protection_system';

async function testMongoDBConnection() {
  let client;
  
  try {
    console.log('🔄 Testing MongoDB connection...');
    console.log(`📍 URI: ${MONGODB_URI}`);
    console.log(`📊 Database: ${DB_NAME}`);
    
    // Connect to MongoDB
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    
    console.log('✅ Successfully connected to MongoDB!');
    
    // Test database access
    const db = client.db(DB_NAME);
    const collections = await db.listCollections().toArray();
    
    console.log('\n📋 Available collections:');
    if (collections.length === 0) {
      console.log('  ℹ️  No collections found. Run setup-mongodb.js to create them.');
    } else {
      collections.forEach(collection => {
        console.log(`  📁 ${collection.name}`);
      });
    }
    
    // Test basic operations
    console.log('\n🧪 Testing basic operations...');
    
    // Test write operation
    const testCollection = db.collection('connection_test');
    const testDoc = { 
      message: 'Connection test', 
      timestamp: new Date(),
      test_id: Math.random().toString(36).substr(2, 9)
    };
    
    const insertResult = await testCollection.insertOne(testDoc);
    console.log(`  ✅ Write test passed (ID: ${insertResult.insertedId})`);
    
    // Test read operation
    const foundDoc = await testCollection.findOne({ _id: insertResult.insertedId });
    console.log(`  ✅ Read test passed (Message: ${foundDoc.message})`);
    
    // Test update operation
    const updateResult = await testCollection.updateOne(
      { _id: insertResult.insertedId },
      { $set: { updated: true, updated_at: new Date() } }
    );
    console.log(`  ✅ Update test passed (Modified: ${updateResult.modifiedCount})`);
    
    // Test delete operation
    const deleteResult = await testCollection.deleteOne({ _id: insertResult.insertedId });
    console.log(`  ✅ Delete test passed (Deleted: ${deleteResult.deletedCount})`);
    
    // Clean up test collection
    await testCollection.drop().catch(() => {}); // Ignore error if collection doesn't exist
    
    console.log('\n🎉 All tests passed! MongoDB is ready for the Evidence Protection System.');
    
  } catch (error) {
    console.error('\n❌ MongoDB connection test failed:');
    console.error(error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Troubleshooting tips:');
      console.log('  1. Make sure MongoDB is installed and running');
      console.log('  2. Check if MongoDB service is started:');
      console.log('     - Windows: net start MongoDB');
      console.log('     - macOS/Linux: sudo systemctl start mongod');
      console.log('  3. Verify MongoDB is listening on the correct port (default: 27017)');
      console.log('  4. Check firewall settings');
    }
    
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('\n🔌 Connection closed.');
    }
  }
}

// Run test if called directly
if (require.main === module) {
  testMongoDBConnection();
}

module.exports = { testMongoDBConnection };