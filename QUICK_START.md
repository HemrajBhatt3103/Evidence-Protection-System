# Quick Start Guide - Evidence Protection System

## Option 1: Local MongoDB Installation (Recommended for Development)

### Windows MongoDB Installation

1. **Download MongoDB Community Server**
   - Go to: https://www.mongodb.com/try/download/community
   - Select "Windows" and "msi" package
   - Download and run the installer

2. **Install MongoDB**
   - Run the downloaded .msi file
   - Choose "Complete" installation
   - **Important**: Check "Install MongoDB as a Service"
   - **Important**: Check "Install MongoDB Compass" (GUI tool)

3. **Start MongoDB Service**
   ```cmd
   # Start MongoDB service
   net start MongoDB
   
   # Verify it's running
   sc query MongoDB
   ```

4. **Test the Evidence Protection System**
   ```bash
   # Test MongoDB connection
   npm run test-mongodb
   
   # Setup database and collections
   npm run setup-mongodb
   
   # Start the application
   npm run dev
   ```

## Option 2: MongoDB Atlas (Cloud Database)

If you prefer not to install MongoDB locally, you can use MongoDB Atlas (free tier available):

### 1. Create MongoDB Atlas Account

1. Go to https://cloud.mongodb.com
2. Sign up for a free account
3. Create a new project
4. Build a new cluster (choose free tier)

### 2. Configure Database Access

1. **Database Access**:
   - Go to "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Username: `evidenceadmin`
   - Password: Generate a secure password
   - Database User Privileges: "Read and write to any database"
   - Click "Add User"

2. **Network Access**:
   - Go to "Network Access" in the left sidebar
   - Click "Add IP Address"
   - Choose "Allow Access from Anywhere" (for development)
   - Click "Confirm"

### 3. Get Connection String

1. Go to "Clusters" in the left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Copy the connection string (it looks like):
   ```
   mongodb+srv://evidenceadmin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

### 4. Configure the Application

Create a `.env` file in your project root:

```env
MONGODB_URI=mongodb+srv://evidenceadmin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/evidence_protection_system?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
PORT=3001
NODE_ENV=development
```

Replace:
- `YOUR_PASSWORD` with the password you created
- `cluster0.xxxxx.mongodb.net` with your actual cluster URL

### 5. Test and Start

```bash
# Test MongoDB connection
npm run test-mongodb

# Setup database and collections
npm run setup-mongodb

# Start the application
npm run dev
```

## Option 3: Docker MongoDB (Alternative)

If you have Docker installed:

```bash
# Start MongoDB in Docker
docker run -d --name mongodb -p 27017:27017 mongo:latest

# Test connection
npm run test-mongodb

# Setup database
npm run setup-mongodb

# Start application
npm run dev
```

## Default Login Credentials

Once the system is running:

- **URL**: http://localhost:3000
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Admin

## Verification Steps

1. **Check MongoDB Connection**:
   ```bash
   npm run test-mongodb
   ```
   Should show: ✅ Successfully connected to MongoDB!

2. **Setup Database**:
   ```bash
   npm run setup-mongodb
   ```
   Should create collections and indexes

3. **Start Application**:
   ```bash
   npm run dev
   ```
   Should start both server (port 3001) and client (port 3000)

4. **Test Login**:
   - Open http://localhost:3000
   - Login with admin/admin123
   - You should see the Evidence Protection System dashboard

## Troubleshooting

### MongoDB Connection Issues

**Error**: `connect ECONNREFUSED ::1:27017`

**Solutions**:
1. **Windows**: Start MongoDB service
   ```cmd
   net start MongoDB
   ```

2. **Check if MongoDB is running**:
   ```cmd
   tasklist | findstr mongod
   ```

3. **Restart MongoDB service**:
   ```cmd
   net stop MongoDB
   net start MongoDB
   ```

### Application Issues

**Error**: `Cannot find module 'mongoose'`
```bash
npm install
```

**Error**: `Port 3000 already in use`
- Close other applications using port 3000
- Or change the port in client/package.json

### Database Issues

**Error**: `Database validation failed`
- Run `npm run setup-mongodb` to create proper collections
- Check that all required fields are provided

## Next Steps

1. **Change Default Password**: Login and change the admin password
2. **Create Users**: Add users with different roles (police, evidence_room, forensic_staff)
3. **Add Evidence**: Start adding evidence items to test the system
4. **Review Logs**: Check the audit logs functionality
5. **Mobile Testing**: Test the responsive interface on mobile devices

## System Features

✅ **Role-Based Access Control**
- Police: Add evidence, view logs
- Evidence Room: Manage storage
- Forensic Staff: Update analysis status
- Admin: Full system access

✅ **Comprehensive Logging**
- All user actions logged
- Evidence access tracking
- IP address and timestamp recording

✅ **Cross-Platform**
- Responsive web interface
- Works on smartphones and PCs
- Progressive Web App (PWA) support

✅ **Security Features**
- JWT authentication
- Password hashing
- Rate limiting
- Input validation

## Support

If you need help:
1. Check the logs in `server/logs/`
2. Review `MONGODB_SETUP.md` for detailed MongoDB setup
3. Test individual components with the provided scripts
4. Ensure all dependencies are installed with `npm install`