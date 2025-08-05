# Evidence Protection System

A comprehensive cross-platform evidence management system designed for law enforcement agencies. The system supports 4 distinct roles with role-based access controls and comprehensive audit logging.

## Features

### 🔐 Role-Based Access Control
- **Police**: Can add new evidence, view evidence, and access logs
- **Evidence Room**: Can update evidence status and storage locations
- **Forensic Staff**: Can update evidence status for analysis
- **Admin**: Full system access including user management and all logs

### 📱 Cross-Platform Support
- Responsive web application that works on smartphones, tablets, and PCs
- Progressive Web App (PWA) - can be installed on mobile devices
- Touch-friendly interface optimized for mobile use

### 📊 Comprehensive Logging
- **Audit Logs**: Track all system actions with user, timestamp, and IP address
- **Evidence Access Logs**: Detailed tracking of who accessed what evidence and when
- **Chain of Custody**: Maintain complete evidence history
- **Real-time Monitoring**: Admin and Police can view all system activities

### 🛡️ Security Features
- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting to prevent abuse
- Helmet.js for security headers
- Input validation and sanitization

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client App    │    │   Express API   │    │   SQLite DB     │
│   (Web/Mobile)  │◄──►│   Server        │◄──►│   Database      │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### 1. Install Dependencies
```bash
# Install server dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 2. Start the System
```bash
# Start both server and client
npm run dev

# Or start individually:
npm run server  # Starts API server on port 3001
npm run client  # Starts client on port 3000
```

### 3. Default Login
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Admin

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get current user profile
- `POST /api/auth/change-password` - Change password

### Evidence Management
- `GET /api/evidence` - List all evidence
- `GET /api/evidence/:id` - Get specific evidence
- `POST /api/evidence` - Add new evidence (Police/Admin only)
- `PUT /api/evidence/:id/status` - Update evidence status
- `GET /api/evidence/:id/access-log` - Get evidence access history

### User Management (Admin only)
- `GET /api/users` - List all users
- `GET /api/users/:id` - Get specific user
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Deactivate user
- `POST /api/users/:id/reset-password` - Reset user password

### Logging & Audit
- `GET /api/logs/audit` - Get audit logs (Admin/Police only)
- `GET /api/logs/evidence-access` - Get evidence access logs
- `GET /api/logs/stats` - Get system statistics (Admin only)

## Database Schema

### Users Table
- `id` - Primary key
- `username` - Unique username
- `email` - User email
- `password_hash` - Hashed password
- `role` - User role (police, evidence_room, forensic_staff, admin)
- `full_name` - Full name
- `badge_number` - Badge number (optional)
- `department` - Department name
- `is_active` - Account status
- `created_at`, `updated_at` - Timestamps

### Evidence Table
- `id` - Primary key
- `case_number` - Associated case number
- `evidence_number` - Unique evidence identifier
- `description` - Evidence description
- `type` - Evidence type (physical, digital, biological, etc.)
- `location_found` - Where evidence was found
- `status` - Current status (collected, stored, in_analysis, returned, destroyed)
- `collected_by` - User who collected the evidence
- `date_collected` - Collection date
- `storage_location` - Current storage location
- `notes` - Additional notes
- `created_at`, `updated_at` - Timestamps

### Audit Logs Table
- `id` - Primary key
- `user_id` - User who performed the action
- `evidence_id` - Related evidence (if applicable)
- `action` - Action performed
- `resource_type` - Type of resource accessed
- `resource_id` - ID of resource accessed
- `details` - Additional details (JSON)
- `ip_address` - User's IP address
- `user_agent` - User's browser/device info
- `timestamp` - When action occurred

### Evidence Access Log Table
- `id` - Primary key
- `evidence_id` - Evidence accessed
- `user_id` - User who accessed
- `action` - Type of access (viewed, modified, transferred, analyzed)
- `reason` - Reason for access
- `timestamp` - When access occurred

## Role Permissions

| Feature | Police | Evidence Room | Forensic Staff | Admin |
|---------|--------|---------------|----------------|-------|
| View Evidence | ✅ | ✅ | ✅ | ✅ |
| Add Evidence | ✅ | ❌ | ❌ | ✅ |
| Update Evidence Status | ❌ | ✅ | ✅ | ✅ |
| View Audit Logs | ✅ | ❌ | ❌ | ✅ |
| View Evidence Access Logs | ✅ | ❌ | ❌ | ✅ |
| User Management | ❌ | ❌ | ❌ | ✅ |
| System Statistics | ❌ | ❌ | ❌ | ✅ |

## Mobile Installation

### Android/iOS
1. Open the web app in your mobile browser
2. Look for "Add to Home Screen" or "Install App" option
3. Follow the prompts to install as a PWA

### Features on Mobile
- Offline capability (basic functionality)
- Native app-like experience
- Push notifications (future enhancement)
- Camera integration for evidence photos (future enhancement)

## Security Considerations

1. **Change Default Password**: Immediately change the default admin password
2. **HTTPS**: Use HTTPS in production environments
3. **Environment Variables**: Store sensitive configuration in environment variables
4. **Database Security**: Secure the SQLite database file with appropriate permissions
5. **Regular Backups**: Implement regular database backups
6. **Audit Reviews**: Regularly review audit logs for suspicious activity

## Development

### Adding New Features
1. Update database schema in `server/database/init.js`
2. Add API endpoints in appropriate route files
3. Update client-side JavaScript in `client/app.js`
4. Add necessary UI components in `client/index.html`
5. Style components in `client/styles.css`

### Testing
```bash
# Run server tests (when implemented)
npm test

# Manual testing checklist:
# - Login with different roles
# - Add/view evidence
# - Check audit logs
# - Test mobile responsiveness
```

## Deployment

### Production Setup
1. Set environment variables:
   ```bash
   export NODE_ENV=production
   export JWT_SECRET=your-secure-secret-key
   export PORT=3001
   ```

2. Build and start:
   ```bash
   npm install --production
   npm start
   ```

3. Use a reverse proxy (nginx) for HTTPS and static file serving

### Docker Deployment (Optional)
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

## Support & Maintenance

- **Logs Location**: `server/logs/`
- **Database Location**: `server/database/evidence.db`
- **Backup Strategy**: Regular SQLite database backups
- **Monitoring**: Check audit logs for system health

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Changelog

### v1.0.0
- Initial release
- Role-based access control
- Evidence management
- Comprehensive audit logging
- Cross-platform web application
- PWA support for mobile devices