const { UserAchievement, ACHIEVEMENT_DEFINITIONS } = require('../models/Achievement');
const Attendance = require('../models/Attendance');
const Membership = require('../models/Membership');

/**
 * Check and award achievements for a user.
 * Returns array of newly unlocked achievement definitions.
 */
const checkAndAwardAchievements = async (userId) => {
  const newlyUnlocked = [];

  // Get already-earned achievement IDs
  const existing = await UserAchievement.find({ user: userId }).select('achievementId');
  const earned = new Set(existing.map(a => a.achievementId));

  // ── Attendance stats ─────────────────────────────────
  const totalVisits = await Attendance.countDocuments({ user: userId });
  const classVisits = await Attendance.countDocuments({ user: userId, type: 'class' });

  // ── Streak calculation ────────────────────────────────
  const recentAttendance = await Attendance.find({ user: userId })
    .sort({ date: -1 })
    .select('date')
    .limit(120);

  let streak = 0;
  if (recentAttendance.length > 0) {
    const dates = [...new Set(recentAttendance.map(a =>
      new Date(a.date).toISOString().slice(0, 10)
    ))].sort().reverse();

    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    streak = 0;
    for (const dateStr of dates) {
      const d = new Date(dateStr);
      const diff = Math.round((currentDate - d) / (1000 * 60 * 60 * 24));
      if (diff <= 1) { streak++; currentDate = d; }
      else break;
    }
  }

  // ── Membership days ───────────────────────────────────
  const activeMembership = await Membership.findOne({ user: userId, status: 'active' }).sort({ startDate: 1 });
  let memberDays = 0;
  if (activeMembership?.startDate) {
    memberDays = Math.floor((Date.now() - new Date(activeMembership.startDate)) / (1000 * 60 * 60 * 24));
  }

  // ── Progress logs ─────────────────────────────────────
  let progressLogs = 0;
  try {
    const ProgressLog = require('../models/ProgressLog');
    progressLogs = await ProgressLog.countDocuments({ user: userId });
  } catch {}

  // ── Evaluate all achievements ──────────────────────────
  for (const def of ACHIEVEMENT_DEFINITIONS) {
    if (earned.has(def.id)) continue;

    let unlocked = false;
    switch (def.category) {
      case 'attendance': unlocked = totalVisits >= def.threshold; break;
      case 'streak':     unlocked = streak >= def.threshold; break;
      case 'classes':    unlocked = classVisits >= def.threshold; break;
      case 'membership': unlocked = memberDays >= def.threshold; break;
      case 'progress':   unlocked = progressLogs >= def.threshold; break;
    }

    if (unlocked) {
      try {
        await UserAchievement.create({ user: userId, achievementId: def.id });
        newlyUnlocked.push(def);
      } catch {}
    }
  }

  return newlyUnlocked;
};

module.exports = { checkAndAwardAchievements };
