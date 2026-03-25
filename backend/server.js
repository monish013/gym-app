require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');

const authRoutes        = require('./routes/auth');
const adminRoutes       = require('./routes/admin');
const paymentRoutes     = require('./routes/payment');
const attendanceRoutes  = require('./routes/attendance');
const achievementRoutes = require('./routes/achievements');
const messageRoutes     = require('./routes/messages');
const progressRoutes    = require('./routes/progress');
const profileRoutes     = require('./routes/profile');

const app = express();

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/admin',        adminRoutes);
app.use('/api/payment',      paymentRoutes);
app.use('/api/attendance',   attendanceRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/messages',     messageRoutes);
app.use('/api/progress',     progressRoutes);
app.use('/api/profile',      profileRoutes);

app.get('/api/health', (_req, res) =>
  res.json({ success: true, message: 'GymApp API running!', timestamp: new Date() })
);

// 404
app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` })
);

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

// ── Database ────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gymapp')
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () =>
      console.log(`🚀 Server running on http://localhost:${PORT}`)
    );
  })
  .catch(err => {
    console.error('❌ MongoDB error:', err.message);
    process.exit(1);
  });

// Suppress unhandled promise rejections in dev (log only)
process.on('unhandledRejection', (reason) => {
  console.warn('⚠ Unhandled rejection:', reason?.message || reason);
});

module.exports = app;

// ── Suppress specific Node.js deprecation warnings ──────────────────────────
// These are from internal packages, not your code
const originalWarn = process.emitWarning.bind(process);
process.emitWarning = (warning, ...args) => {
  // Suppress punycode deprecation (comes from node internals / old packages)
  if (typeof warning === 'string' && warning.includes('punycode')) return;
  originalWarn(warning, ...args);
};
