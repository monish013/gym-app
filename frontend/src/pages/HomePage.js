import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { checkIn, getMyAttendance, getMyAchievements } from '../utils/api';
import SidebarLayout from '../components/SidebarLayout';
import ProfilePhotoUploader from '../components/ProfilePhotoUploader';

const quickLinks = [
  { icon:'📅', label:'Book a Class',    path:'/classes',     color:'#e8ff00' },
  { icon:'💳', label:'My Membership',   path:'/membership',  color:'#44ff88' },
  { icon:'🏋️', label:'Workout Plans',   path:'/workouts',    color:'#ff9500' },
  { icon:'📊', label:'Track Progress',  path:'/progress',    color:'#00cfff' },
  { icon:'📋', label:'Attendance',      path:'/attendance',  color:'#ff44aa' },
  { icon:'🏆', label:'Achievements',    path:'/achievements',color:'#ffcc00' },
  { icon:'👥', label:'Community',       path:'/community',   color:'#aa44ff' },
];

export default function HomePage() {
  const { user, membership } = useAuth();
  const navigate = useNavigate();
  const [attendanceStats, setAttendanceStats] = useState(null);
  const [achievements, setAchievements] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [toast, setToast] = useState('');
  const [showPhoto, setShowPhoto] = useState(false);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const initials = user?.name ? user.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : 'U';
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(''),3500); };

  useEffect(() => {
    const now = new Date();
    getMyAttendance({ month: now.getMonth()+1, year: now.getFullYear() })
      .then(res => {
        setAttendanceStats(res.data.stats);
        const todayStr = new Date().toISOString().slice(0,10);
        const todayRecord = res.data.records?.find(r => r.date?.slice(0,10)===todayStr);
        setCheckedInToday(!!todayRecord?.checkIn);
      }).catch(()=>{});
    getMyAchievements().then(res=>setAchievements(res.data)).catch(()=>{});
  }, []);

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const res = await checkIn({ type:'gym' });
      setCheckedInToday(true);
      setAttendanceStats(prev=>prev?{...prev,total:(prev.total||0)+1,thisMonth:(prev.thisMonth||0)+1}:prev);
      showToast('✓ Checked in successfully!');
      if(res.data.newAchievements?.length>0)
        setTimeout(()=>showToast(`🏆 Achievement: ${res.data.newAchievements[0].title}!`),1500);
    } catch(err){ showToast(err.response?.data?.message||'Check-in failed.'); }
    finally{ setCheckingIn(false); }
  };

  const isActive = membership?.status==='active';
  const daysLeft = membership?.endDate ? Math.max(0,Math.ceil((new Date(membership.endDate)-Date.now())/86400000)) : null;

  return (
    <SidebarLayout title="Dashboard">
      {toast && <div className="toast">{toast}</div>}
      {showPhoto && <ProfilePhotoUploader onClose={() => setShowPhoto(false)} />}

      <div className="dash-hero">
        <div>
          <p className="dash-greeting">{greeting} 👋</p>
          <h1 className="dash-name">{user?.name?.split(' ')[0]}</h1>
          <p className="dash-sub">{isActive ? `${membership.plan.name} · ${daysLeft} days left` : 'No active membership yet.'}</p>
        </div>
        <div className="dash-member-card">
          {/* Clickable avatar */}
          <div className="dmc-avatar-wrap" onClick={() => setShowPhoto(true)} title="Change profile photo">
            {user?.avatar
              ? <img src={user.avatar} alt="Profile" className="dmc-avatar-img" />
              : <div className="dmc-avatar">{initials}</div>
            }
            <div className="dmc-avatar-edit">📷</div>
          </div>
          <div>
            <div className="dmc-name">{user?.name}</div>
            <div className="dmc-email">{user?.email}</div>
            <div className={`dmc-badge ${isActive?'active':'inactive'}`}>{isActive?'✓ Active Member':'⚠ No Active Plan'}</div>
          </div>
          <div className="dmc-id">
            <div className="dmc-id-num">#{String(user?.id||user?._id||'0001').slice(-4)}</div>
            <div className="dmc-id-label">MEMBER ID</div>
          </div>
        </div>
      </div>

      <div className={`checkin-banner ${checkedInToday?'done':''}`}>
        <div className="cib-left">
          <div className="cib-icon">{checkedInToday?'✅':'📍'}</div>
          <div>
            <div className="cib-title">{checkedInToday?"You're checked in!":'Check in to the gym'}</div>
            <div className="cib-sub">{checkedInToday?`Streak: ${attendanceStats?.streak||0} days 🔥`:'Mark your attendance for today'}</div>
          </div>
        </div>
        {!checkedInToday&&<button className="cib-btn" onClick={handleCheckIn} disabled={checkingIn}>{checkingIn?'...':'Check In'}</button>}
      </div>

      <div className="dash-stats" style={{marginBottom:24}}>
        <div className="dash-stat"><div className="ds-val">{attendanceStats?.streak??'—'}</div><div className="ds-label">Day Streak 🔥</div></div>
        <div className="dash-stat"><div className="ds-val">{attendanceStats?.thisMonth??'—'}</div><div className="ds-label">This Month</div></div>
        <div className="dash-stat"><div className="ds-val">{attendanceStats?.total??'—'}</div><div className="ds-label">Total Visits</div></div>
        <div className="dash-stat"><div className="ds-val">{achievements?.earnedCount??'—'}</div><div className="ds-label">Achievements</div></div>
      </div>

      {!isActive&&(
        <div className="membership-alert" onClick={()=>navigate('/membership')}>
          <span>💳</span><span>Activate a membership plan to unlock full access.</span><span className="ma-cta">View Plans →</span>
        </div>
      )}
      {isActive&&daysLeft<=7&&(
        <div className="membership-alert expiring" onClick={()=>navigate('/membership')}>
          <span>⚠️</span><span>Your {membership.plan.name} expires in <strong>{daysLeft} days</strong>.</span><span className="ma-cta">Renew →</span>
        </div>
      )}

      <h2 className="section-title" style={{margin:'20px 0 14px'}}>Quick Access</h2>
      <div className="quick-grid">
        {quickLinks.map((q,i)=>(
          <button key={i} className="quick-card" onClick={()=>navigate(q.path)} style={{'--qc':q.color}}>
            <span className="qc-icon">{q.icon}</span>
            <span className="qc-label">{q.label}</span>
            <span className="qc-arrow">→</span>
          </button>
        ))}
      </div>

      {achievements?.achievements?.filter(a=>a.earned).length>0&&(
        <>
          <h2 className="section-title" style={{margin:'28px 0 14px'}}>Recent Achievements</h2>
          <div className="mini-achievements">
            {achievements.achievements.filter(a=>a.earned).slice(0,4).map(a=>(
              <div key={a.id} className="mini-ach"><span className="ma-icon">{a.icon}</span><span className="ma-title">{a.title}</span></div>
            ))}
            <button className="mini-ach view-all" onClick={()=>navigate('/achievements')}>
              <span className="ma-icon">→</span><span className="ma-title">View All</span>
            </button>
          </div>
        </>
      )}
    </SidebarLayout>
  );
}
