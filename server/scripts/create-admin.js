const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/evidence_protection_system';

// User schema (simplified for this script)
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password_hash: { type: String, required: true },
  role: { type: String, required: true, enum: ['police', 'evidence_room', 'forensic_staff', 'admin'] },
  full_name: { type: String, required: true },
  badge_number: { type: String },
  department: { type: String },
  is_active: { type: Boolean, default: true }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const User = mongoose.model('User', userSchema);

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin user exists
    const existingAdmin = await User.findOne({ username: 'admin' });
    
    if (existingAdmin) {
      console.log('ℹ️  Admin user already exists');
      console.log('📋 Admin user details:');
      console.log(`   Username: ${existingAdmin.username}`);
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Role: ${existingAdmin.role}`);
      console.log(`   Active: ${existingAdmin.is_active}`);
      console.log(`   Created: ${existingAdmin.created_at}`);
      
      // Update password to ensure it's correct
      const newPasswordHash = await bcrypt.hash('admin123', 10);
      existingAdmin.password_hash = newPasswordHash;
      await existingAdmin.save();
      console.log('🔄 Password updated to ensure it\'s "admin123"');
    } else {
      // Create new admin user
      console.log('🔨 Creating new admin user...');
      
      const passwordHash = await bcrypt.hash('admin123', 10);
      
      const adminUser = new User({
        username: 'admin',
        email: 'admin@evidence-system.local',
        password_hash: passwordHash,
        role: 'admin',
        full_name: 'System Administrator',
        department: 'IT Department',
        badge_number: 'ADMIN001',
        is_active: true
      });

      await adminUser.save();
      console.log('✅ Admin user created successfully!');
    }

    console.log('\n🎯 Login Credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    console.log('   Role: admin');

    // Test password verification
    const testUser = await User.findOne({ username: 'admin' });
    const isPasswordValid = await bcrypt.compare('admin123', testUser.password_hash);
    console.log(`\n🔐 Password verification test: ${isPasswordValid ? '✅ PASSED' : '❌ FAILED'}`);

    if (!isPasswordValid) {
      console.log('🔧 Fixing password...');
      const correctHash = await bcrypt.hash('admin123', 10);
      testUser.password_hash = correctHash;
      await testUser.save();
      console.log('✅ Password fixed!');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Connection closed');
  }
}

// Run the script
createAdminUser();