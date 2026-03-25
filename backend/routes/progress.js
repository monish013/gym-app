const express = require('express');
const router = express.Router();
const ProgressLog = require('../models/ProgressLog');
const { protect } = require('../middleware/auth');
const { checkAndAwardAchievements } = require('../utils/achievementChecker');

router.get('/my', protect, async (req, res) => {
  try {
    const logs = await ProgressLog.find({ user: req.user._id }).sort({ date: 1 });
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { date, weight, chest, waist, hips, bicep, note } = req.body;
    if (!weight) return res.status(400).json({ success: false, message: 'Weight is required.' });

    const log = await ProgressLog.create({ user: req.user._id, date: date || new Date(), weight, chest, waist, hips, bicep, note });
    const newAchievements = await checkAndAwardAchievements(req.user._id);
    res.status(201).json({ success: true, log, newAchievements });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    await ProgressLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
