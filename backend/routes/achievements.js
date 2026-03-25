const express = require('express');
const router = express.Router();
const { UserAchievement, ACHIEVEMENT_DEFINITIONS } = require('../models/Achievement');
const { protect } = require('../middleware/auth');
const { checkAndAwardAchievements } = require('../utils/achievementChecker');

// ─── GET MY ACHIEVEMENTS ──────────────────────────────────────────────────────
router.get('/my', protect, async (req, res) => {
  try {
    const earned = await UserAchievement.find({ user: req.user._id }).sort({ unlockedAt: -1 });
    const earnedIds = new Set(earned.map(a => a.achievementId));

    const all = ACHIEVEMENT_DEFINITIONS.map(def => ({
      ...def,
      earned: earnedIds.has(def.id),
      unlockedAt: earned.find(e => e.achievementId === def.id)?.unlockedAt || null,
      seen: earned.find(e => e.achievementId === def.id)?.seen ?? true,
    }));

    const unseen = earned.filter(a => !a.seen).length;
    res.json({ success: true, achievements: all, earnedCount: earned.length, total: all.length, unseen });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── MARK SEEN ────────────────────────────────────────────────────────────────
router.post('/mark-seen', protect, async (req, res) => {
  try {
    await UserAchievement.updateMany({ user: req.user._id, seen: false }, { seen: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── TRIGGER CHECK (called after actions) ────────────────────────────────────
router.post('/check', protect, async (req, res) => {
  try {
    const newlyUnlocked = await checkAndAwardAchievements(req.user._id);
    res.json({ success: true, newlyUnlocked });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
