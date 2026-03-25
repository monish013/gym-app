import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getAdminStats, getAdminUsers, deleteUser,
  getRevenue, getRevenuePlans, getPaymentHistory,
  getPendingPayments, getExpiringMembers, getTodayAttendance, logout
} from '../utils/api';

const TABS = [
  { id:'overview',    icon:'📊', label:'Overview'        },
  { id:'revenue',     icon:'💰', label:'Revenue'         },
  { id:'members',     icon:'👥', label:'Members'         },
  { id:'payments',    icon:'🧾', label:'Payments'        },
  { id:'attendance',  icon:'📋', label:'Attendance'      },
  { id:'expiring',    icon:'⚠️', label:'Expiring'        },
];

// Mini bar chart component
const BarChart = ({ data, valueKey='revenue', color='#e8ff00' }) => {
  if (!data?.length) return <div style={{color:'var(--text-dim)',fontSize:13,padding:'20px 0'}}>No data yet.</div>;
  const max = Math.max(...data.map(d => d[valueKey])) || 1;
  return (
    <div className="bar-chart">
      {data.map((d, i) => (
        <div key={i} className="bar-col">
          <div className="bar-val" style={{ color }}>
            {d[valueKey] > 999 ? `₹${Math.round(d[valueKey]/1000)}k` : d[valueKey] > 0 ? (valueKey==='revenue'?`₹${d[valueKey]}`:`${d[valueKey]}`) : ''}
          </div>
          <div className="bar-fill-wrap">
            <div className="bar-fill" style={{ height: `${(d[valueKey]/max)*100}%`, background: color }} />
          </div>
          <div className="bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  );
};

export default function AdminHomePage() {
  const { logoutUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [revenuePeriod, setRevenuePeriod] = useState('monthly');
  const [planBreakdown, setPlanBreakdown] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [expiringMembers, setExpiringMembers] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const loadStats = useCallback(async () => {
    try { const r = await getAdminStats(); setStats(r.data.stats); } catch {}
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  useEffect(() => {
    setLoading(true);
    const load = async () => {
      try {
        if (tab === 'revenue') {
          const [rv, pl] = await Promise.all([getRevenue({ period: revenuePeriod }), getRevenuePlans()]);
          setRevenueData(rv.data.data || []);
          setPlanBreakdown(pl.data.data || []);
        } else if (tab === 'members') {
          const r = await getAdminUsers({ search, limit: 50 });
          setUsers(r.data.users || []);
        } else if (tab === 'payments') {
          const [ph, pp] = await Promise.all([getPaymentHistory({ limit: 30 }), getPendingPayments()]);
          setPayments(ph.data.payments || []);
          setPendingPayments(pp.data.pending || []);
        } else if (tab === 'attendance') {
          const r = await getTodayAttendance();
          setTodayAttendance(r.data.records || []);
        } else if (tab === 'expiring') {
          const r = await getExpiringMembers();
          setExpiringMembers(r.data.expiring || []);
        }
      } catch {}
      setLoading(false);
    };
    load();
  }, [tab, search, revenuePeriod]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete member "${name}"? This cannot be undone.`)) return;
    try {
      await deleteUser(id);
      setUsers(prev => prev.filter(u => u._id !== id));
      loadStats();
      showToast('User deleted.');
    } catch { showToast('Failed to delete.'); }
  };

  const handleLogout = async () => {
    try { await logout(); } catch {}
    logoutUser();
    navigate('/login', { replace: true });
  };

  const fmtCurrency = (n) => n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : n >= 1000 ? `₹${(n/1000).toFixed(1)}k` : `₹${n}`;

  return (
    <div className="admin-shell">
      {toast && <div className="toast">{toast}</div>}

      {/* Admin Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-top">
          <div className="admin-logo">⚙️ Admin</div>
        </div>
        <nav className="admin-nav">
          {TABS.map(t => (
            <button key={t.id} className={`admin-nav-item ${tab===t.id?'active':''}`} onClick={() => setTab(t.id)}>
              <span>{t.icon}</span><span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <button className="sidebar-logout" onClick={handleLogout}><span>🚪</span><span>Logout</span></button>
        </div>
      </aside>

      {/* Admin Main */}
      <div className="admin-main">
        <header className="topbar">
          <h1 className="topbar-title">{TABS.find(t=>t.id===tab)?.label}</h1>
          <div className="topbar-right">
            <span className="admin-badge">Administrator</span>
          </div>
        </header>

        <main className="page-content">

          {/* ── OVERVIEW ── */}
          {tab === 'overview' && (
            <>
              <div className="admin-stats-grid">
                {[
                  { label:'Total Members',  val: stats?.totalUsers,    icon:'👥', color:'#e8ff00' },
                  { label:'Active Plans',   val: stats?.activeMembers, icon:'✅', color:'#44ff88' },
                  { label:'Today Revenue',  val: stats?.todayRevenue != null ? fmtCurrency(stats.todayRevenue) : '—', icon:'💰', color:'#ff9500' },
                  { label:'Month Revenue',  val: stats?.monthRevenue != null ? fmtCurrency(stats.monthRevenue) : '—', icon:'📈', color:'#00cfff' },
                  { label:'Today Check-ins',val: stats?.todayCheckins, icon:'📋', color:'#ff44aa' },
                  { label:'Expiring Soon',  val: stats?.expiringSoon,  icon:'⚠️', color:'#ffcc00' },
                  { label:'New Today',      val: stats?.newToday,      icon:'🆕', color:'#aa44ff' },
                  { label:'Total Revenue',  val: stats?.totalRevenue != null ? fmtCurrency(stats.totalRevenue) : '—', icon:'🏦', color:'#44ff88' },
                ].map((s, i) => (
                  <div key={i} className="admin-stat-card" style={{'--asc': s.color}}>
                    <div className="asc-icon">{s.icon}</div>
                    <div className="asc-val">{s.val ?? '—'}</div>
                    <div className="asc-label">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="admin-quick-actions">
                <h2 className="section-title" style={{marginBottom:14}}>Quick Actions</h2>
                <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
                  {TABS.filter(t=>t.id!=='overview').map(t=>(
                    <button key={t.id} className="admin-quick-btn" onClick={()=>setTab(t.id)}>
                      {t.icon} {t.label} →
                    </button>
                  ))}
                </div>
              </div>

              {/* Expiring warning */}
              {stats?.expiringSoon > 0 && (
                <div className="membership-alert expiring" style={{marginTop:20,cursor:'pointer'}} onClick={()=>setTab('expiring')}>
                  <span>⚠️</span>
                  <span><strong>{stats.expiringSoon}</strong> memberships expiring in the next 7 days</span>
                  <span className="ma-cta">View →</span>
                </div>
              )}
            </>
          )}

          {/* ── REVENUE ── */}
          {tab === 'revenue' && (
            <>
              <div className="admin-stats-grid" style={{gridTemplateColumns:'repeat(3,1fr)',marginBottom:28}}>
                <div className="admin-stat-card" style={{'--asc':'#e8ff00'}}><div className="asc-icon">💰</div><div className="asc-val">{stats?.totalRevenue!=null?fmtCurrency(stats.totalRevenue):'—'}</div><div className="asc-label">Total Revenue</div></div>
                <div className="admin-stat-card" style={{'--asc':'#44ff88'}}><div className="asc-icon">📅</div><div className="asc-val">{stats?.monthRevenue!=null?fmtCurrency(stats.monthRevenue):'—'}</div><div className="asc-label">This Month</div></div>
                <div className="admin-stat-card" style={{'--asc':'#00cfff'}}><div className="asc-icon">☀️</div><div className="asc-val">{stats?.todayRevenue!=null?fmtCurrency(stats.todayRevenue):'—'}</div><div className="asc-label">Today</div></div>
              </div>

              <div className="chart-card" style={{marginBottom:20}}>
                <div className="chart-header">
                  <h3>Revenue Chart</h3>
                  <div style={{display:'flex',gap:8}}>
                    <button className={`filter-chip ${revenuePeriod==='daily'?'active':''}`} onClick={()=>setRevenuePeriod('daily')}>Daily</button>
                    <button className={`filter-chip ${revenuePeriod==='monthly'?'active':''}`} onClick={()=>setRevenuePeriod('monthly')}>Monthly</button>
                  </div>
                </div>
                <BarChart data={revenueData} valueKey="revenue" color="#e8ff00" />
              </div>

              <div className="chart-card">
                <div className="chart-header"><h3>Plan Breakdown</h3></div>
                {planBreakdown.length===0 ? (
                  <div style={{color:'var(--text-dim)',fontSize:13,padding:'12px 0'}}>No plan data yet.</div>
                ) : (
                  <table style={{width:'100%'}}>
                    <thead><tr><th>Plan</th><th>Members</th><th>Revenue</th><th>Avg</th></tr></thead>
                    <tbody>
                      {planBreakdown.map((p,i)=>(
                        <tr key={i}>
                          <td>{p.name}</td>
                          <td style={{color:'var(--acid)'}}>{p.count}</td>
                          <td style={{color:'var(--green)'}}>₹{p.revenue?.toLocaleString('en-IN')}</td>
                          <td style={{color:'var(--text-muted)'}}>₹{Math.round(p.revenue/p.count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── MEMBERS ── */}
          {tab === 'members' && (
            <div className="users-table-wrap">
              <div className="table-header">
                <span style={{fontFamily:'Barlow Condensed,sans-serif',fontWeight:700,color:'var(--text-muted)',letterSpacing:1}}>
                  {users.length} members
                </span>
                <input className="search-input" placeholder="Search name or email..."
                  value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              {loading ? (
                <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div>
              ) : (
                <table>
                  <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Plan</th><th>Joined</th><th>Action</th></tr></thead>
                  <tbody>
                    {users.map((u,i)=>(
                      <tr key={u._id}>
                        <td style={{color:'var(--text-dim)',fontSize:12}}>{i+1}</td>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>{u.phone}</td>
                        <td><span className={`badge ${u.isVerified?'badge-green':'badge-red'}`}>{u.isVerified?'Verified':'Pending'}</span></td>
                        <td><span style={{color:u.activeMembership?'var(--acid)':'var(--text-dim)',fontSize:12}}>{u.activeMembership||'None'}</span></td>
                        <td>{new Date(u.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</td>
                        <td><button className="del-btn" onClick={()=>handleDelete(u._id,u.name)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ── PAYMENTS ── */}
          {tab === 'payments' && (
            <>
              {pendingPayments.length > 0 && (
                <div className="membership-alert expiring" style={{marginBottom:20}}>
                  <span>⏳</span><span><strong>{pendingPayments.length}</strong> pending payments (incomplete checkouts)</span>
                </div>
              )}
              <h2 className="section-title" style={{marginBottom:14}}>Payment History</h2>
              <div className="users-table-wrap">
                {loading ? <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div> :
                payments.length===0 ? <div className="empty-state"><div>🧾</div><p>No payments yet.</p></div> : (
                  <table>
                    <thead><tr><th>Member</th><th>Plan</th><th>Amount</th><th>Status</th><th>Method</th><th>Date</th></tr></thead>
                    <tbody>
                      {payments.map(p=>(
                        <tr key={p._id}>
                          <td>{p.user?.name||'—'}<div style={{fontSize:11,color:'var(--text-dim)'}}>{p.user?.email}</div></td>
                          <td>{p.plan?.name}</td>
                          <td style={{color:'var(--acid)'}}>₹{p.amountPaid}</td>
                          <td><span className={`badge ${p.status==='active'?'badge-green':'badge-red'}`}>{p.status}</span></td>
                          <td>{p.paymentMethod||'—'}</td>
                          <td>{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── ATTENDANCE ── */}
          {tab === 'attendance' && (
            <>
              <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:20}}>
                <h2 className="section-title" style={{margin:0}}>Today's Attendance</h2>
                <span className="badge badge-green">{todayAttendance.length} checked in</span>
              </div>
              <div className="users-table-wrap">
                {loading ? <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div> :
                todayAttendance.length===0 ? <div className="empty-state"><div>📋</div><p>No check-ins today yet.</p></div> : (
                  <table>
                    <thead><tr><th>Member</th><th>Type</th><th>Check In</th><th>Check Out</th><th>Duration</th></tr></thead>
                    <tbody>
                      {todayAttendance.map(r=>(
                        <tr key={r._id}>
                          <td>{r.user?.name}<div style={{fontSize:11,color:'var(--text-dim)'}}>{r.user?.email}</div></td>
                          <td><span className="badge badge-green">{r.type}</span></td>
                          <td>{r.checkIn?new Date(r.checkIn).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):'—'}</td>
                          <td>{r.checkOut?new Date(r.checkOut).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):'—'}</td>
                          <td>{r.durationMinutes?`${r.durationMinutes} min`:'Active'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── EXPIRING ── */}
          {tab === 'expiring' && (
            <>
              <div style={{marginBottom:20}}>
                <h2 className="section-title" style={{marginBottom:6}}>Expiring Memberships</h2>
                <p style={{color:'var(--text-muted)',fontSize:14}}>Members whose plans expire within the next 7 days.</p>
              </div>
              <div className="users-table-wrap">
                {loading ? <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div> :
                expiringMembers.length===0 ? <div className="empty-state"><div>✅</div><p>No memberships expiring soon.</p></div> : (
                  <table>
                    <thead><tr><th>Member</th><th>Plan</th><th>Amount</th><th>Expires</th><th>Days Left</th></tr></thead>
                    <tbody>
                      {expiringMembers.map(m=>{
                        const days=Math.max(0,Math.ceil((new Date(m.endDate)-Date.now())/86400000));
                        return (
                          <tr key={m._id}>
                            <td>{m.user?.name}<div style={{fontSize:11,color:'var(--text-dim)'}}>{m.user?.email}</div></td>
                            <td>{m.plan?.name}</td>
                            <td style={{color:'var(--acid)'}}>₹{m.amountPaid}</td>
                            <td>{new Date(m.endDate).toLocaleDateString('en-IN')}</td>
                            <td><span className={`badge ${days<=3?'badge-red':'badge-yellow'}`}>{days} days</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

        </main>
      </div>
    </div>
  );
}
