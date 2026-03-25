import React, { useState, useEffect } from 'react';
import { getMyAttendance, checkIn, checkOut } from '../utils/api';
import SidebarLayout from '../components/SidebarLayout';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({});
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [checkedIn,  setCheckedIn]  = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchData = async (preserveState = false) => {
    if (!preserveState) setLoading(true);
    try {
      const res = await getMyAttendance({ month, year });
      const fetchedRecords = res.data.records || [];
      setRecords(fetchedRecords);
      setStats(res.data.stats || {});

      // Find today's record — compare date robustly
      const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
      const todayRecord = fetchedRecords.find(r => {
        const recDate = new Date(r.date).toLocaleDateString('en-CA');
        return recDate === todayStr;
      });

      setCheckedIn(!!todayRecord?.checkIn);
      setCheckedOut(!!todayRecord?.checkOut);
    } catch {}
    if (!preserveState) setLoading(false);
  };

  useEffect(() => { fetchData(); }, [month]); // eslint-disable-line

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await checkIn({ type: 'gym' });
      // Set state immediately — don't wait for fetchData
      setCheckedIn(true);
      setCheckedOut(false);
      showToast('✓ Checked in! Have a great workout 💪');
      fetchData(true); // background refresh, don't reset checkedIn/Out
    } catch (err) {
      showToast(err.response?.data?.message || 'Check-in failed.');
    } finally { setActionLoading(false); }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      await checkOut();
      // Set state immediately — don't wait for fetchData
      setCheckedOut(true);
      showToast('✓ Checked out! Great session today 🎉');
      fetchData(true); // background refresh, don't reset checkedOut
    } catch (err) {
      showToast(err.response?.data?.message || 'Check-out failed.');
    } finally { setActionLoading(false); }
  };

  // Build calendar
  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const attendedDays = new Set(records.map(r => new Date(r.date).getDate()));
  const todayDate = new Date().getDate();
  const todayMonth = new Date().getMonth() + 1;

  return (
    <SidebarLayout title="Attendance">
      {toast && <div className="toast">{toast}</div>}

      {/* Check-in Controls */}
      <div className="att-controls">
        <div className="att-status">
          <div className={`att-dot ${checkedIn && !checkedOut ? 'in' : checkedOut ? 'out-done' : 'out'}`} />
          <span>
            {checkedOut ? '✅ Session complete' : checkedIn ? '🟢 Checked In Today' : '⚪ Not Checked In'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {/* Check In — visible only if not yet checked in */}
          {!checkedIn && (
            <button className="btn btn-primary" style={{ maxWidth: 140, padding: '10px 20px', fontSize: 14 }}
              onClick={handleCheckIn} disabled={actionLoading}>
              {actionLoading ? '...' : '📍 Check In'}
            </button>
          )}
          {/* Check Out — visible only after check-in, before check-out */}
          {checkedIn && !checkedOut && (
            <button className="btn btn-primary" style={{ maxWidth: 160, padding: '10px 20px', fontSize: 14, background: 'var(--green)' }}
              onClick={handleCheckOut} disabled={actionLoading}>
              {actionLoading ? '...' : '🚪 Check Out'}
            </button>
          )}
          {/* Session done */}
          {checkedOut && (
            <span style={{ color: 'var(--green)', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center' }}>
              Session recorded ✓
            </span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="dash-stats" style={{ marginBottom: 28 }}>
        <div className="dash-stat"><div className="ds-val" style={{ color:'#ff9500' }}>{stats.streak ?? 0}</div><div className="ds-label">Current Streak 🔥</div></div>
        <div className="dash-stat"><div className="ds-val">{stats.thisMonth ?? 0}</div><div className="ds-label">This Month</div></div>
        <div className="dash-stat"><div className="ds-val" style={{ color:'#44ff88' }}>{stats.total ?? 0}</div><div className="ds-label">Total Visits</div></div>
        <div className="dash-stat"><div className="ds-val">{stats.thisMonth ? Math.round((stats.thisMonth/daysInMonth)*100)+'%' : '0%'}</div><div className="ds-label">Consistency</div></div>
      </div>

      {/* Month Selector */}
      <div className="month-selector">
        <button onClick={() => setMonth(m => Math.max(1, m-1))} disabled={month <= 1}>‹</button>
        <span>{MONTHS[month-1]} {year}</span>
        <button onClick={() => setMonth(m => Math.min(12, m+1))} disabled={month >= todayMonth}>›</button>
      </div>

      {/* Calendar */}
      <div className="calendar-card">
        <div className="cal-grid-header">
          {DAYS.map(d => <div key={d} className="cal-day-label">{d}</div>)}
        </div>
        <div className="cal-grid">
          {Array(firstDay).fill(null).map((_, i) => <div key={`e${i}`} />)}
          {Array(daysInMonth).fill(null).map((_, i) => {
            const day = i + 1;
            const isToday = day === todayDate && month === todayMonth;
            const attended = attendedDays.has(day);
            const isFuture = month === todayMonth && day > todayDate;
            return (
              <div key={day} className={`cal-day ${attended ? 'attended' : ''} ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}`}>
                {day}
                {attended && <span className="cal-dot">●</span>}
              </div>
            );
          })}
        </div>
        <div className="cal-legend">
          <span><span className="cal-dot attended">●</span> Attended</span>
          <span><span className="cal-dot today">○</span> Today</span>
          <span><span className="cal-dot future">○</span> Upcoming</span>
        </div>
      </div>

      {/* Log Table */}
      <h2 className="section-title" style={{ margin: '28px 0 14px' }}>Visit Log</h2>
      <div className="users-table-wrap">
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center' }}><div className="spinner" /></div>
        ) : records.length === 0 ? (
          <div className="empty-state"><div>📋</div><p>No attendance records for {MONTHS[month-1]}.</p></div>
        ) : (
          <table>
            <thead><tr><th>Date</th><th>Day</th><th>Type</th><th>Check In</th><th>Check Out</th><th>Duration</th></tr></thead>
            <tbody>
              {[...records].reverse().map(r => (
                <tr key={r._id}>
                  <td>{new Date(r.date).toLocaleDateString('en-IN')}</td>
                  <td>{DAYS[new Date(r.date).getDay()]}</td>
                  <td><span className="badge badge-green">{r.type}</span></td>
                  <td>{r.checkIn ? new Date(r.checkIn).toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit'}) : '—'}</td>
                  <td>{r.checkOut ? new Date(r.checkOut).toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit'}) : '—'}</td>
                  <td>{r.durationMinutes ? `${r.durationMinutes} min` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </SidebarLayout>
  );
}