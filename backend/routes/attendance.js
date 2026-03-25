const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const { protect } = require('../middleware/auth');
const { checkAndAwardAchievements } = require('../utils/achievementChecker');

// ─── CHECK IN ─────────────────────────────────────────────────────────────────
router.post('/checkin', protect, async (req, res) => {
  try {
    const { type = 'gym', className } = req.body;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const existing = await Attendance.findOne({
      user: req.user._id,
      date: { $gte: startOfDay, $lte: endOfDay },
      type,
    });

    if (existing && existing.checkIn) {
      return res.status(400).json({ success: false, message: 'Already checked in today.' });
    }

    const entry = existing || new Attendance({
      user: req.user._id,
      date: todayMidnight,
      type,
      className,
    });
    entry.checkIn = new Date();
    await entry.save();

    const newAchievements = await checkAndAwardAchievements(req.user._id);
    res.json({ success: true, message: 'Check-in recorded!', entry, newAchievements });
  } catch (err) {
    console.error('Checkin error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── CHECK OUT ────────────────────────────────────────────────────────────────
router.post('/checkout', protect, async (req, res) => {
  try {
    // Use a date range for today to avoid timezone edge cases
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const entry = await Attendance.findOne({
      user: req.user._id,
      date: { $gte: startOfDay, $lte: endOfDay },
    });

    if (!entry) {
      return res.status(404).json({ success: false, message: 'No check-in found for today. Please check in first.' });
    }
    if (!entry.checkIn) {
      return res.status(400).json({ success: false, message: 'You have not checked in yet.' });
    }
    if (entry.checkOut) {
      return res.status(400).json({ success: false, message: 'Already checked out today.' });
    }

    entry.checkOut = new Date();
    entry.durationMinutes = Math.round((entry.checkOut - new Date(entry.checkIn)) / 60000);
    await entry.save();

    res.json({ success: true, message: 'Check-out recorded!', entry });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── MY ATTENDANCE ────────────────────────────────────────────────────────────
router.get('/my', protect, async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const y = parseInt(year) || now.getFullYear();
    const m = parseInt(month) || now.getMonth() + 1;

    const startDate = new Date(y, m - 1, 1);
    const endDate   = new Date(y, m, 0, 23, 59, 59);

    const records = await Attendance.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    // Compute streak
    const allRecords = await Attendance.find({ user: req.user._id })
      .sort({ date: -1 }).select('date').limit(120);
    const dateSet = new Set(allRecords.map(a => new Date(a.date).toISOString().slice(0, 10)));
    let streak = 0, checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);
    while (dateSet.has(checkDate.toISOString().slice(0, 10))) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    const total = await Attendance.countDocuments({ user: req.user._id });
    const thisMonth = records.length;

    res.json({ success: true, records, stats: { streak, total, thisMonth } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── ADMIN: ALL ATTENDANCE ────────────────────────────────────────────────────
router.get('/admin/today', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin only.' });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const records = await Attendance.find({ date: { $gte: today, $lt: tomorrow } })
      .populate('user', 'name email phone').sort({ checkIn: -1 });
    res.json({ success: true, records, count: records.length });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;