const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth');
const evidenceRoutes = require('./routes/evidence');
const logRoutes = require('./routes/logs');
const userRoutes = require('./routes/users');
const { initDatabase } = require('./database/init');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/evidence', evidenceRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/users', userRoutes);

// Initialize database
initDatabase();

app.listen(PORT, () => {
  logger.info(`Evidence Protection System server running on port ${PORT}`);
});

module.exports = app;