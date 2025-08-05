# MongoDB Setup Guide for Evidence Protection System

This guide will help you set up MongoDB for the Evidence Protection System.

## Prerequisites

### 1. Install MongoDB

#### Windows:
1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Run the installer and follow the setup wizard
3. Choose "Complete" installation
4. Install MongoDB as a Windows Service (recommended)
5. Install MongoDB Compass (GUI tool) if desired

#### macOS:
```bash
# Using Homebrew
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB service
brew services start mongodb/brew/mongodb-community
```

#### Linux (Ubuntu/Debian):
```bash
# Import MongoDB public GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Update package database
sudo apt-get update

# Install MongoDB
sudo apt-get install -y mongodb-org

# Start MongoDB service
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 2. Verify MongoDB Installation

Check if MongoDB is running:

#### Windows:
```cmd
# Check if MongoDB service is running
sc query MongoDB

# Or check if mongod process is running
tasklist | findstr mongod
```

#### macOS/Linux:
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Or check the process
ps aux | grep mongod
```

### 3. Test MongoDB Connection

```bash
# Connect to MongoDB shell
mongosh

# Or if using older version
mongo
```

You should see a MongoDB shell prompt like:
```
test>
```

## Evidence Protection System Setup

### 1. Test MongoDB Connection

First, test if the application can connect to MongoDB:

```bash
npm run test-mongodb
```

Expected output:
```
✅ Successfully connected to MongoDB!
📋 Available collections:
🧪 Testing basic operations...
  ✅ Write test passed
  ✅ Read test passed  
  ✅ Update test passed
  ✅ Delete test passed
🎉 All tests passed! MongoDB is ready for the Evidence Protection System.
```

### 2. Setup Database and Collections

Run the MongoDB setup script to create the database, collections, and indexes:

```bash
npm run setup-mongodb
```

Expected output:
```
✅ Connected to MongoDB server
📝 Creating collections...
  ✅ Users collection created
  ✅ Evidence collection created
  ✅ Audit logs collection created
  ✅ Evidence access logs collection created
🔍 Creating indexes...
  ✅ Users indexes created
  ✅ Evidence indexes created
  ✅ Audit logs indexes created
  ✅ Evidence access logs indexes created
✅ MongoDB setup completed successfully!
```

### 3. Start the Application

```bash
npm run dev
```

The application will:
1. Connect to MongoDB
2. Create the default admin user
3. Start the server on port 3001
4. Start the client on port 3000

## Database Configuration

### Default Configuration

The application uses these default MongoDB settings:

- **Host**: localhost
- **Port**: 27017
- **Database**: evidence_protection_system
- **Connection URI**: mongodb://localhost:27017/evidence_protection_system

### Custom Configuration

You can customize the MongoDB connection using environment variables:

```bash
# Set custom MongoDB URI
export MONGODB_URI="mongodb://username:password@host:port/database"

# For MongoDB Atlas (cloud)
export MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/evidence_protection_system"

# Start the application
npm start
```

### Environment Variables

Create a `.env` file in the project root:

```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/evidence_protection_system

# JWT Secret (change this in production!)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Configuration
PORT=3001
NODE_ENV=development
```

## Database Schema

### Collections Overview

1. **users** - System users with role-based access
2. **evidences** - Evidence items and metadata
3. **auditlogs** - System activity audit trail
4. **evidenceaccesslogs** - Evidence access tracking

### Users Collection

```javascript
{
  _id: ObjectId,
  username: String (unique),
  email: String (unique),
  password_hash: String,
  role: String (enum: ['police', 'evidence_room', 'forensic_staff', 'admin']),
  full_name: String,
  badge_number: String (optional),
  department: String (optional),
  is_active: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Evidence Collection

```javascript
{
  _id: ObjectId,
  case_number: String,
  evidence_number: String (unique),
  description: String,
  type: String (enum: ['physical', 'digital', 'biological', 'document', 'other']),
  location_found: String (optional),
  status: String (enum: ['collected', 'stored', 'in_analysis', 'returned', 'destroyed']),
  collected_by: ObjectId (ref: User),
  date_collected: Date,
  storage_location: String (optional),
  notes: String (optional),
  attachments: Array (optional),
  tags: Array (optional),
  createdAt: Date,
  updatedAt: Date
}
```

### Audit Logs Collection

```javascript
{
  _id: ObjectId,
  user_id: ObjectId (ref: User),
  evidence_id: ObjectId (ref: Evidence, optional),
  action: String,
  resource_type: String,
  resource_id: String (optional),
  details: Object,
  ip_address: String,
  user_agent: String,
  session_id: String (optional),
  success: Boolean,
  error_message: String (optional),
  timestamp: Date
}
```

### Evidence Access Logs Collection

```javascript
{
  _id: ObjectId,
  evidence_id: ObjectId (ref: Evidence),
  user_id: ObjectId (ref: User),
  action: String (enum: ['viewed', 'modified', 'transferred', 'analyzed', 'downloaded', 'printed']),
  reason: String (optional),
  previous_values: Object (optional),
  new_values: Object (optional),
  ip_address: String,
  user_agent: String,
  session_id: String (optional),
  duration_seconds: Number (optional),
  timestamp: Date
}
```

## MongoDB Management

### Using MongoDB Compass (GUI)

1. Download and install MongoDB Compass
2. Connect to: `mongodb://localhost:27017`
3. Navigate to `evidence_protection_system` database
4. Browse collections and documents

### Using MongoDB Shell

```bash
# Connect to the database
mongosh evidence_protection_system

# List collections
show collections

# View users
db.users.find().pretty()

# View evidence
db.evidences.find().pretty()

# View recent audit logs
db.auditlogs.find().sort({timestamp: -1}).limit(10).pretty()

# Count documents
db.users.countDocuments()
db.evidences.countDocuments()
```

### Backup and Restore

#### Backup Database
```bash
# Backup entire database
mongodump --db evidence_protection_system --out ./backup

# Backup specific collection
mongodump --db evidence_protection_system --collection users --out ./backup
```

#### Restore Database
```bash
# Restore entire database
mongorestore --db evidence_protection_system ./backup/evidence_protection_system

# Restore specific collection
mongorestore --db evidence_protection_system --collection users ./backup/evidence_protection_system/users.bson
```

## Troubleshooting

### Common Issues

#### 1. Connection Refused
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solutions:**
- Check if MongoDB service is running
- Verify MongoDB is listening on port 27017
- Check firewall settings

#### 2. Authentication Failed
```
Error: Authentication failed
```

**Solutions:**
- Check username and password in connection string
- Verify user has proper permissions
- Check if authentication is enabled in MongoDB

#### 3. Database Not Found
```
Error: Database 'evidence_protection_system' not found
```

**Solutions:**
- Run `npm run setup-mongodb` to create the database
- Check if you're connecting to the correct MongoDB instance

#### 4. Collection Validation Error
```
Error: Document failed validation
```

**Solutions:**
- Check that all required fields are provided
- Verify data types match the schema
- Check enum values are valid

### Performance Optimization

1. **Indexes**: All necessary indexes are created automatically
2. **Connection Pooling**: Mongoose handles connection pooling
3. **TTL Indexes**: Old logs are automatically deleted
4. **Text Search**: Full-text search is available on evidence

### Security Considerations

1. **Change Default Credentials**: Update the default admin password
2. **Enable Authentication**: Configure MongoDB authentication in production
3. **Use SSL/TLS**: Enable encryption for production deployments
4. **Network Security**: Restrict MongoDB access to authorized IPs
5. **Regular Backups**: Implement automated backup strategy

## Production Deployment

### MongoDB Atlas (Cloud)

1. Create account at https://cloud.mongodb.com
2. Create a new cluster
3. Add database user
4. Whitelist IP addresses
5. Get connection string
6. Set MONGODB_URI environment variable

### Self-Hosted Production

1. Configure MongoDB authentication
2. Enable SSL/TLS
3. Set up replica sets for high availability
4. Configure monitoring and alerting
5. Implement backup strategy
6. Secure network access

## Support

If you encounter issues:

1. Check the application logs in `server/logs/`
2. Test MongoDB connection with `npm run test-mongodb`
3. Verify MongoDB service status
4. Check MongoDB logs (usually in `/var/log/mongodb/` on Linux)
5. Review this setup guide

For additional help, consult:
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [Node.js MongoDB Driver](https://mongodb.github.io/node-mongodb-native/)