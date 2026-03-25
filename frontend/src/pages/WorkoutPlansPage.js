import React, { useState } from 'react';
import SidebarLayout from '../components/SidebarLayout';

const PLANS = [
  {
    id: 'beginner',
    name: 'Beginner Foundation',
    level: 'Beginner',
    duration: '4 Weeks',
    goal: 'Build Habit',
    color: '#44ff88',
    trainer: 'Priya Sharma',
    days: 3,
    description: 'Perfect for those just starting out. Builds a solid foundation with full-body workouts 3 days a week.',
    schedule: [
      { day: 'Day 1 – Full Body A', exercises: ['Goblet Squat 3×12', 'Push-Up 3×10', 'Dumbbell Row 3×12', 'Plank 3×30s', 'Hip Bridge 3×15'] },
      { day: 'Day 2 – Rest / Walk', exercises: ['20-min brisk walk', 'Light stretching'] },
      { day: 'Day 3 – Full Body B', exercises: ['Leg Press 3×12', 'Dumbbell Press 3×10', 'Lat Pulldown 3×12', 'Dead Bug 3×10', 'Step-Ups 3×12'] },
      { day: 'Day 4 – Rest', exercises: ['Active recovery', 'Foam roll'] },
      { day: 'Day 5 – Full Body C', exercises: ['Romanian Deadlift 3×10', 'Incline Push-Up 3×12', 'Cable Row 3×12', 'Side Plank 3×20s', 'Calf Raise 3×15'] },
    ],
  },
  {
    id: 'fat-loss',
    name: 'Fat Loss Shred',
    level: 'Intermediate',
    duration: '6 Weeks',
    goal: 'Lose Fat',
    color: '#ff4444',
    trainer: 'Rahul Verma',
    days: 5,
    description: 'High-intensity program combining strength training and cardio to maximize fat loss.',
    schedule: [
      { day: 'Day 1 – Upper Push', exercises: ['Bench Press 4×10', 'OHP 3×10', 'Incline DB Press 3×12', 'Tricep Dip 3×12', 'HIIT Cardio 15 mins'] },
      { day: 'Day 2 – Lower', exercises: ['Squat 4×8', 'Leg Curl 3×12', 'Leg Extension 3×12', 'Walking Lunge 3×12', 'Jump Rope 15 mins'] },
      { day: 'Day 3 – Upper Pull', exercises: ['Deadlift 4×6', 'Pull-Up 3×8', 'Barbell Row 3×10', 'Face Pull 3×15', 'Bike 20 mins'] },
      { day: 'Day 4 – Active Rest', exercises: ['Yoga / Stretching 30 mins'] },
      { day: 'Day 5 – Full Body HIIT', exercises: ['Burpees 4×10', 'KB Swing 4×15', 'Box Jump 3×10', 'Battle Rope 3×30s', 'Sprint Intervals 10 mins'] },
    ],
  },
  {
    id: 'muscle',
    name: 'Muscle Builder',
    level: 'Intermediate',
    duration: '8 Weeks',
    goal: 'Build Muscle',
    color: '#ff9500',
    trainer: 'Amit Singh',
    days: 4,
    description: 'Classic push-pull-legs split designed for hypertrophy and strength gains.',
    schedule: [
      { day: 'Day 1 – Chest & Triceps', exercises: ['Flat Bench 4×8', 'Incline DB Press 3×10', 'Cable Fly 3×12', 'Skull Crusher 3×12', 'Tricep Pushdown 3×15'] },
      { day: 'Day 2 – Back & Biceps', exercises: ['Deadlift 4×6', 'Weighted Pull-Up 3×8', 'Seated Cable Row 3×10', 'DB Curl 3×12', 'Hammer Curl 3×12'] },
      { day: 'Day 3 – Rest', exercises: ['Full rest or light walk'] },
      { day: 'Day 4 – Legs', exercises: ['Back Squat 4×8', 'Romanian DL 3×10', 'Leg Press 3×12', 'Leg Curl 3×12', 'Calf Raise 4×15'] },
      { day: 'Day 5 – Shoulders & Abs', exercises: ['OHP 4×8', 'Lateral Raise 3×15', 'Face Pull 3×15', 'Cable Crunch 3×15', 'Hanging Leg Raise 3×12'] },
    ],
  },
  {
    id: 'strength',
    name: 'Powerlifting Strength',
    level: 'Advanced',
    duration: '12 Weeks',
    goal: 'Max Strength',
    color: '#e8ff00',
    trainer: 'Amit Singh',
    days: 4,
    description: 'Structured around the Big 3 lifts. Progressive overload for serious strength gains.',
    schedule: [
      { day: 'Day 1 – Squat Focus', exercises: ['Back Squat 5×5', 'Front Squat 3×5', 'Pause Squat 3×3', 'Leg Press 3×8', 'Core Work 15 mins'] },
      { day: 'Day 2 – Bench Focus', exercises: ['Bench Press 5×5', 'Close Grip Bench 3×5', 'OHP 3×5', 'DB Accessory 3×10', 'Tricep Work 3×12'] },
      { day: 'Day 3 – Rest', exercises: ['Mobility work', 'Foam rolling'] },
      { day: 'Day 4 – Deadlift Focus', exercises: ['Conventional DL 5×3', 'Romanian DL 3×5', 'Rack Pull 3×3', 'Back Accessory 3×8', 'Grip Work'] },
      { day: 'Day 5 – Dynamic Effort', exercises: ['Speed Squat 8×2', 'Speed Bench 8×3', 'GPP Conditioning 20 mins'] },
    ],
  },
];

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const GOALS = ['All', 'Build Habit', 'Lose Fat', 'Build Muscle', 'Max Strength'];

export default function WorkoutPlansPage() {
  const [levelFilter, setLevelFilter] = useState('All');
  const [goalFilter, setGoalFilter] = useState('All');
  const [expanded, setExpanded] = useState(null);
  const [active, setActive] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const filtered = PLANS.filter(p =>
    (levelFilter === 'All' || p.level === levelFilter) &&
    (goalFilter === 'All' || p.goal === goalFilter)
  );

  const handleActivate = (plan) => {
    setActive(plan.id);
    showToast(`✓ "${plan.name}" is now your active plan!`);
  };

  return (
    <SidebarLayout title="Workout Plans">
      {toast && <div className="toast">{toast}</div>}

      {active && (
        <div className="active-plan-banner">
          🏋️ Active Plan: <strong>{PLANS.find(p => p.id === active)?.name}</strong>
          <button onClick={() => setActive(null)}>Change Plan</button>
        </div>
      )}

      {/* Filters */}
      <div className="filter-row" style={{ marginBottom: 8 }}>
        <span style={{ color: 'var(--text-dim)', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', marginRight: 8 }}>Level:</span>
        {LEVELS.map(l => (
          <button key={l} className={`filter-chip ${levelFilter === l ? 'active' : ''}`}
            onClick={() => setLevelFilter(l)}>{l}</button>
        ))}
      </div>
      <div className="filter-row">
        <span style={{ color: 'var(--text-dim)', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', marginRight: 8 }}>Goal:</span>
        {GOALS.map(g => (
          <button key={g} className={`filter-chip ${goalFilter === g ? 'active' : ''}`}
            onClick={() => setGoalFilter(g)}>{g}</button>
        ))}
      </div>

      <div className="workout-list">
        {filtered.map(plan => (
          <div key={plan.id} className={`workout-card ${active === plan.id ? 'active-wc' : ''}`}
            style={{ '--wc': plan.color }}>
            <div className="wc-header" onClick={() => setExpanded(expanded === plan.id ? null : plan.id)}>
              <div className="wc-left">
                <div className="wc-tags">
                  <span className="wc-level" style={{ color: plan.color, borderColor: plan.color + '44', background: plan.color + '11' }}>{plan.level}</span>
                  <span className="wc-goal">{plan.goal}</span>
                </div>
                <h3 className="wc-name">{plan.name}</h3>
                <p className="wc-desc">{plan.description}</p>
                <div className="wc-meta">
                  <span>👤 {plan.trainer}</span>
                  <span>📅 {plan.duration}</span>
                  <span>🗓 {plan.days} days/week</span>
                </div>
              </div>
              <div className="wc-right">
                {active === plan.id && <div className="wc-active-badge">ACTIVE</div>}
                <div className="wc-expand">{expanded === plan.id ? '▲' : '▼'}</div>
              </div>
            </div>

            {expanded === plan.id && (
              <div className="wc-schedule">
                {plan.schedule.map((day, i) => (
                  <div key={i} className="wc-day">
                    <div className="wc-day-title">{day.day}</div>
                    <div className="wc-exercises">
                      {day.exercises.map((ex, j) => (
                        <div key={j} className="wc-ex">
                          <span style={{ color: plan.color }}>▸</span> {ex}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                <button className="wc-activate-btn"
                  style={active === plan.id ? { background: plan.color, color: '#000' } : {}}
                  onClick={() => handleActivate(plan)}>
                  {active === plan.id ? '✓ Currently Active' : 'Start This Plan'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </SidebarLayout>
  );
}
