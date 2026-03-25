import React, { useState, useEffect } from 'react';
import { getMyAchievements, markAchievementsSeen } from '../utils/api';
import SidebarLayout from '../components/SidebarLayout';

const CATEGORIES = ['All','attendance','streak','classes','membership','progress'];
const CAT_LABELS  = { All:'All', attendance:'Attendance', streak:'Streaks', classes:'Classes', membership:'Membership', progress:'Progress' };

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState([]);
  const [earnedCount, setEarnedCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [cat, setCat] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyAchievements()
      .then(res => {
        setAchievements(res.data.achievements || []);
        setEarnedCount(res.data.earnedCount || 0);
        setTotal(res.data.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    // Mark all seen
    markAchievementsSeen().catch(() => {});
  }, []);

  const filtered = achievements.filter(a => cat === 'All' || a.category === cat);
  const pct = total > 0 ? Math.round((earnedCount / total) * 100) : 0;

  return (
    <SidebarLayout title="Achievements">
      {/* Progress Overview */}
      <div className="ach-overview">
        <div className="ach-overview-left">
          <div className="ach-big-num">{earnedCount}<span>/{total}</span></div>
          <div className="ach-progress-label">Achievements Unlocked</div>
          <div className="ach-bar-wrap">
            <div className="ach-bar"><div className="ach-fill" style={{ width: pct + '%' }} /></div>
            <span>{pct}%</span>
          </div>
        </div>
        <div className="ach-overview-right">
          {achievements.filter(a => a.earned).slice(0, 5).map(a => (
            <div key={a.id} className="ach-recent-item">
              <span className="ach-icon">{a.icon}</span>
              <span>{a.title}</span>
            </div>
          ))}
          {earnedCount === 0 && <div style={{ color: 'var(--text-dim)', fontSize: 14 }}>Complete actions to earn your first badge!</div>}
        </div>
      </div>

      {/* Filter */}
      <div className="filter-row" style={{ marginBottom: 20 }}>
        {CATEGORIES.map(c => (
          <button key={c} className={`filter-chip ${cat === c ? 'active' : ''}`}
            onClick={() => setCat(c)}>
            {CAT_LABELS[c]}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></div>
      ) : (
        <div className="ach-grid">
          {filtered.map(a => (
            <div key={a.id} className={`ach-card ${a.earned ? 'earned' : 'locked'}`}>
              <div className="ach-card-icon">{a.earned ? a.icon : '🔒'}</div>
              <div className="ach-card-title">{a.title}</div>
              <div className="ach-card-desc">{a.desc}</div>
              {a.earned ? (
                <div className="ach-card-date">
                  Unlocked {new Date(a.unlockedAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}
                </div>
              ) : (
                <div className="ach-card-locked">Locked</div>
              )}
            </div>
          ))}
        </div>
      )}
    </SidebarLayout>
  );
}
