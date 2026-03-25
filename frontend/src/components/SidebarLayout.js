import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logout, getMyAchievements } from '../utils/api';
import ProfilePhotoUploader from './ProfilePhotoUploader';

const navItems = [
  { path: '/home',         icon: '🏠', label: 'Dashboard'      },
  { path: '/classes',      icon: '📅', label: 'Class Booking'  },
  { path: '/membership',   icon: '💳', label: 'Membership'     },
  { path: '/workouts',     icon: '🏋️', label: 'Workout Plans'  },
  { path: '/progress',     icon: '📊', label: 'Progress'       },
  { path: '/attendance',   icon: '📋', label: 'Attendance'     },
  { path: '/achievements', icon: '🏆', label: 'Achievements'   },
  { path: '/community',    icon: '👥', label: 'Community'      },
];

export default function SidebarLayout({ children, title }) {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unseenAchievements, setUnseenAchievements] = useState(0);
  const [showPhotoUploader, setShowPhotoUploader] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  useEffect(() => {
    getMyAchievements()
      .then(res => setUnseenAchievements(res.data.unseen || 0))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try { await logout(); } catch {}
    logoutUser();
    navigate('/login', { replace: true });
  };

  return (
    <div className={`sidebar-layout ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      {mobileOpen && <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />}

      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-logo">
            <span className="logo-icon">💪</span>
            {!collapsed && <span className="logo-text">GymApp</span>}
          </div>
          <button className="collapse-btn" onClick={() => setCollapsed(p => !p)}>
            {collapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              {!collapsed && <span className="nav-label">{item.label}</span>}
              {!collapsed && item.path === '/achievements' && unseenAchievements > 0 && (
                <span className="nav-badge">{unseenAchievements}</span>
              )}
              {collapsed && item.path === '/achievements' && unseenAchievements > 0 && (
                <span className="nav-badge-dot" />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {/* Avatar / profile area */}
          <div
            className={`sidebar-user ${collapsed ? 'collapsed' : ''}`}
            onClick={() => setShowPhotoUploader(true)}
            title="Change profile photo"
            style={{ cursor: 'pointer' }}
          >
            <div className="sidebar-avatar-wrap">
              {user?.avatar
                ? <img src={user.avatar} alt="Profile" className="sidebar-avatar-img" />
                : <div className="sidebar-avatar">{initials}</div>
              }
              {!collapsed && <div className="sidebar-avatar-edit">📷</div>}
            </div>
            {!collapsed && (
              <div className="sidebar-user-info">
                <div className="sidebar-user-name">{user?.name?.split(' ')[0]}</div>
                <div className="sidebar-user-role">
                  {user?.membershipStatus === 'active' ? '✓ Active Member' : 'Member'}
                </div>
              </div>
            )}
          </div>
          <button className="sidebar-logout" onClick={handleLogout} title="Logout">
            <span>🚪</span>
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      <div className="sidebar-main">
        <header className="topbar">
          <button className="mobile-menu-btn" onClick={() => setMobileOpen(p => !p)}>☰</button>
          <h1 className="topbar-title">{title}</h1>
          <div className="topbar-right">
            {/* Topbar avatar */}
            <div
              className="topbar-avatar-wrap"
              onClick={() => setShowPhotoUploader(true)}
              title="Change profile photo"
            >
              {user?.avatar
                ? <img src={user.avatar} alt="Profile" className="topbar-avatar-img" />
                : <div className="topbar-avatar-initials">{initials}</div>
              }
            </div>
            <span className="topbar-greeting">Hey, <strong>{user?.name?.split(' ')[0]}</strong></span>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>

      {/* Photo uploader modal */}
      {showPhotoUploader && (
        <ProfilePhotoUploader onClose={() => setShowPhotoUploader(false)} />
      )}
    </div>
  );
}