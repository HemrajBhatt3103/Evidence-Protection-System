const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../database/init');
const { authenticateToken, authorizeRoles, logActivity } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Get all users (Admin only)
router.get('/', authenticateToken, authorizeRoles('admin'), 
  logActivity('view_users', 'users'), async (req, res) => {
  try {
    const users = await User.find()
      .select('-password_hash')
      .sort({ created_at: -1 });

    res.json(users);
  } catch (error) {
    logger.error('Database error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single user (Admin only)
router.get('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password_hash');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    logger.error('Database error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new user (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), 
  logActivity('create_user', 'users'), async (req, res) => {
  try {
    const {
      username,
      email,
      password,
      role,
      full_name,
      badge_number,
      department
    } = req.body;

    if (!username || !email || !password || !role || !full_name) {
      return res.status(400).json({ 
        error: 'Username, email, password, role, and full name are required' 
      });
    }

    const validRoles = ['police', 'evidence_room', 'forensic_staff', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if username or email already exists
    const existingUser = await User.findOne({
      $or: [
        { username: username.toLowerCase() },
        { email: email.toLowerCase() }
      ]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    const newUser = new User({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password_hash: passwordHash,
      role,
      full_name,
      badge_number,
      department
    });

    const savedUser = await newUser.save();

    logger.info('User created successfully:', { 
      userId: savedUser._id, 
      username: savedUser.username, 
      role: savedUser.role 
    });

    res.status(201).json({ 
      id: savedUser._id, 
      message: 'User created successfully',
      username: savedUser.username,
      role: savedUser.role
    });
  } catch (error) {
    logger.error('Database error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), 
  logActivity('update_user', 'users'), async (req, res) => {
  try {
    const {
      email,
      role,
      full_name,
      badge_number,
      department,
      is_active
    } = req.body;

    const validRoles = ['police', 'evidence_room', 'forensic_staff', 'admin'];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update fields if provided
    if (email !== undefined) user.email = email.toLowerCase();
    if (role !== undefined) user.role = role;
    if (full_name !== undefined) user.full_name = full_name;
    if (badge_number !== undefined) user.badge_number = badge_number;
    if (department !== undefined) user.department = department;
    if (is_active !== undefined) user.is_active = is_active;

    await user.save();

    logger.info('User updated successfully:', { userId: req.params.id });
    res.json({ message: 'User updated successfully' });
  } catch (error) {
    logger.error('Database error updating user:', error);
    if (error.code === 11000) { // Duplicate key error
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Reset user password (Admin only)
router.post('/:id/reset-password', authenticateToken, authorizeRoles('admin'),
  logActivity('reset_user_password', 'users'), async (req, res) => {
  try {
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);
    user.password_hash = passwordHash;
    await user.save();

    logger.info('Password reset successfully:', { userId: req.params.id });
    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    logger.error('Database error resetting password:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Deactivate user (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'),
  logActivity('deactivate_user', 'users'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.is_active = false;
    await user.save();

    logger.info('User deactivated successfully:', { userId: req.params.id });
    res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    logger.error('Database error deactivating user:', error);
    res.status(500).json({ error: 'Failed to deactivate user' });
  }
});

module.exports = router;