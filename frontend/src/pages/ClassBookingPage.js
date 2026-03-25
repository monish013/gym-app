import React, { useState, useEffect } from 'react';
import SidebarLayout from '../components/SidebarLayout';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const ALL_CLASSES = [
  { id:1,  name:'Power Yoga',      trainer:'Priya Sharma', time:'06:00 AM', duration:60, day:'Mon', category:'Yoga',     spots:12, total:15, color:'#e8ff00' },
  { id:2,  name:'HIIT Blast',      trainer:'Rahul Verma',  time:'07:00 AM', duration:45, day:'Mon', category:'Cardio',   spots:5,  total:20, color:'#ff4444' },
  { id:3,  name:'CrossFit WOD',    trainer:'Amit Singh',   time:'06:30 AM', duration:60, day:'Tue', category:'CrossFit', spots:8,  total:12, color:'#ff9500' },
  { id:4,  name:'Zumba',           trainer:'Neha Kapoor',  time:'08:00 AM', duration:50, day:'Tue', category:'Dance',    spots:3,  total:25, color:'#ff44aa' },
  { id:5,  name:'Strength & Tone', trainer:'Rahul Verma',  time:'05:30 PM', duration:60, day:'Wed', category:'Strength', spots:10, total:15, color:'#00cfff' },
  { id:6,  name:'Morning Stretch', trainer:'Priya Sharma', time:'07:00 AM', duration:30, day:'Wed', category:'Yoga',     spots:15, total:20, color:'#e8ff00' },
  { id:7,  name:'Kickboxing',      trainer:'Amit Singh',   time:'06:00 PM', duration:60, day:'Thu', category:'Combat',   spots:7,  total:15, color:'#ff4444' },
  { id:8,  name:'Spin Cycle',      trainer:'Neha Kapoor',  time:'07:00 AM', duration:45, day:'Thu', category:'Cardio',   spots:0,  total:15, color:'#ff9500' },
  { id:9,  name:'Full Body Burn',  trainer:'Rahul Verma',  time:'06:00 AM', duration:60, day:'Fri', category:'Strength', spots:6,  total:18, color:'#44ff88' },
  { id:10, name:'Pilates Core',    trainer:'Priya Sharma', time:'09:00 AM', duration:50, day:'Sat', category:'Yoga',     spots:9,  total:12, color:'#e8ff00' },
  { id:11, name:'Zumba Party',     trainer:'Neha Kapoor',  time:'08:00 AM', duration:60, day:'Sat', category:'Dance',    spots:20, total:30, color:'#ff44aa' },
  { id:12, name:'Yoga Flow',       trainer:'Priya Sharma', time:'07:30 AM', duration:60, day:'Sun', category:'Yoga',     spots:11, total:15, color:'#e8ff00' },
];

const CATEGORIES = ['All', 'Yoga', 'Cardio', 'Strength', 'CrossFit', 'Dance', 'Combat'];
const STORAGE_KEY = 'gymapp_booked_classes';

export default function ClassBookingPage() {
  const [selectedDay,      setSelectedDay]      = useState('Mon');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [toast, setToast] = useState('');

  // Load booked IDs from localStorage on mount — persists across day switching
  const [booked, setBooked] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  // Persist to localStorage whenever booked changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(booked));
  }, [booked]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleBook = (cls) => {
    const alreadyBooked = booked.includes(cls.id);
    if (!alreadyBooked && cls.spots === 0) return; // full

    if (alreadyBooked) {
      setBooked(prev => prev.filter(id => id !== cls.id));
      showToast(`Cancelled: ${cls.name}`);
    } else {
      setBooked(prev => [...prev, cls.id]);
      showToast(`✓ Booked: ${cls.name} on ${cls.day} at ${cls.time}`);
    }
  };

  const filtered = ALL_CLASSES.filter(c =>
    c.day === selectedDay &&
    (selectedCategory === 'All' || c.category === selectedCategory)
  );

  const myBookings = ALL_CLASSES.filter(c => booked.includes(c.id));

  return (
    <SidebarLayout title="Class Booking">
      {toast && <div className="toast">{toast}</div>}

      {/* Day Selector */}
      <div className="day-selector">
        {DAYS.map(d => {
          const dayBookedCount = ALL_CLASSES.filter(c => c.day === d && booked.includes(c.id)).length;
          return (
            <button key={d} className={`day-btn ${selectedDay === d ? 'active' : ''}`}
              onClick={() => setSelectedDay(d)}>
              {d}
              <span className="day-dot" style={dayBookedCount > 0 ? { background: 'var(--green)', color: '#000' } : {}}>
                {dayBookedCount > 0 ? `✓${dayBookedCount}` : ALL_CLASSES.filter(c => c.day === d).length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Filter */}
      <div className="filter-row">
        {CATEGORIES.map(cat => (
          <button key={cat} className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>

      {/* Classes Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: 40 }}>😴</div>
          <p>No classes on {selectedDay} for this category.</p>
        </div>
      ) : (
        <div className="classes-grid">
          {filtered.map(cls => {
            const isBooked = booked.includes(cls.id);
            const isFull   = cls.spots === 0 && !isBooked;
            const pct      = Math.round(((cls.total - cls.spots) / cls.total) * 100);

            return (
              <div key={cls.id}
                className={`class-card ${isBooked ? 'booked' : ''} ${isFull ? 'full' : ''}`}>
                {/* Booked ribbon */}
                {isBooked && (
                  <div className="cc-booked-ribbon">✓ BOOKED</div>
                )}

                <div className="cc-top" style={{ borderColor: cls.color }}>
                  <div className="cc-category" style={{ color: cls.color }}>{cls.category}</div>
                  <div className="cc-time">{cls.time}</div>
                </div>
                <h3 className="cc-name">{cls.name}</h3>
                <div className="cc-trainer">👤 {cls.trainer}</div>
                <div className="cc-duration">⏱ {cls.duration} mins</div>

                <div className="cc-spots-bar">
                  <div className="cc-spots-fill" style={{ width: pct + '%', background: cls.color }} />
                </div>
                <div className="cc-spots-label">
                  {cls.spots === 0 ? '🔴 Full' : `${cls.spots} spots left`}
                </div>

                <button
                  className={`cc-btn ${isBooked ? 'cancel' : ''} ${isFull ? 'disabled' : ''}`}
                  onClick={() => handleBook(cls)}
                  disabled={isFull}
                  style={isBooked ? {} : isFull ? {} : { background: cls.color }}
                >
                  {isFull ? 'Class Full' : isBooked ? '✕ Cancel Booking' : '+ Book Now'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* My Bookings Summary — shows ALL booked across all days */}
      {myBookings.length > 0 && (
        <div className="bookings-summary">
          <h3>📋 My Bookings ({myBookings.length})</h3>
          <div className="bookings-list">
            {myBookings.map(c => (
              <div key={c.id} className="booking-chip">
                <span style={{ color: c.color }}>●</span>
                <span>{c.name}</span>
                <span className="bc-day">{c.day} · {c.time}</span>
                <button onClick={() => handleBook(c)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}