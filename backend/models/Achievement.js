const mongoose = require('mongoose');

const ACHIEVEMENT_DEFINITIONS = [
  // Attendance
  { id: 'first_visit',     title: 'First Step',       icon: '👟', desc: 'Visited the gym for the first time',         category: 'attendance',   threshold: 1   },
  { id: 'visits_10',       title: '10 Strong',         icon: '💪', desc: 'Attended the gym 10 times',                  category: 'attendance',   threshold: 10  },
  { id: 'visits_50',       title: 'Half Century',      icon: '🏅', desc: 'Attended the gym 50 times',                  category: 'attendance',   threshold: 50  },
  { id: 'visits_100',      title: 'Century Club',      icon: '🏆', desc: 'Attended the gym 100 times',                 category: 'attendance',   threshold: 100 },
  // Streaks
  { id: 'streak_7',        title: 'Week Warrior',      icon: '🔥', desc: 'Worked out 7 days in a row',                 category: 'streak',       threshold: 7   },
  { id: 'streak_30',       title: 'Month Machine',     icon: '⚡', desc: 'Worked out 30 days in a row',                category: 'streak',       threshold: 30  },
  { id: 'streak_90',       title: 'Iron Will',         icon: '💎', desc: 'Worked out 90 days in a row',                category: 'streak',       threshold: 90  },
  // Classes
  { id: 'class_1',         title: 'Class Act',         icon: '📅', desc: 'Booked your first class',                    category: 'classes',      threshold: 1   },
  { id: 'class_10',        title: 'Regular',           icon: '🎯', desc: 'Attended 10 classes',                        category: 'classes',      threshold: 10  },
  { id: 'class_25',        title: 'Class Champion',    icon: '🥇', desc: 'Attended 25 classes',                        category: 'classes',      threshold: 25  },
  // Membership
  { id: 'member_1mo',      title: 'Member',            icon: '🪪', desc: 'Active member for 1 month',                  category: 'membership',   threshold: 30  },
  { id: 'member_6mo',      title: 'Loyal Member',      icon: '⭐', desc: 'Active member for 6 months',                 category: 'membership',   threshold: 180 },
  { id: 'member_1yr',      title: 'Legend',            icon: '👑', desc: 'Active member for 1 full year',              category: 'membership',   threshold: 365 },
  // Weight / Progress
  { id: 'first_log',       title: 'Data Nerd',         icon: '📊', desc: 'Logged your first measurement',              category: 'progress',     threshold: 1   },
  { id: 'logs_10',         title: 'Consistent',        icon: '📈', desc: 'Logged 10 measurements',                     category: 'progress',     threshold: 10  },
  { id: 'goal_reached',    title: 'Goal Getter',       icon: '🎉', desc: 'Reached your weight goal',                   category: 'progress',     threshold: 1   },
];

const userAchievementSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  achievementId: { type: String, required: true },
  unlockedAt:  { type: Date, default: Date.now },
  seen:        { type: Boolean, default: false },
});

userAchievementSchema.index({ user: 1, achievementId: 1 }, { unique: true });

const UserAchievement = mongoose.model('UserAchievement', userAchievementSchema);

module.exports = { UserAchievement, ACHIEVEMENT_DEFINITIONS };
