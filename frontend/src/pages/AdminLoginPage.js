import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminLogin } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginUser } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return setError('Both fields are required.');
    setLoading(true);
    try {
      const res = await adminLogin(form);
      loginUser(res.data.token, res.data.user);
      navigate('/admin/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-brand" style={{ background: '#e8ff00', border: 'none' }}>
        <div>
          <div className="brand-logo" style={{ color: '#0e0e0e' }}>⚙️ Admin</div>
          <div className="brand-tagline" style={{ color: '#0e0e0e' }}>Control Panel</div>
          <div style={{ marginTop: 48 }}>
            <p style={{ color: '#0e0e0e', fontSize: 14, lineHeight: 1.9, fontWeight: 500 }}>
               Restricted access only<br />
              📊 Manage all gym members<br />
              📈 View analytics & reports<br />
              🗑 Full user management
            </p>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="form-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <h1 style={{ margin: 0 }}>Admin Login</h1>
            <span className="admin-badge">Restricted</span>
          </div>
          <p className="subtitle">Enter your admin credentials to access the control panel.</p>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div className="field">
              <label>Admin Email</label>
              <input
                name="email"
                type="email"
                placeholder=""
                value={form.email}
                onChange={handleChange}
                autoFocus
              />
            </div>
            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  placeholder=""
                  value={form.password}
                  onChange={handleChange}
                  style={{ paddingRight: 50 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer',
                    fontSize: 16, padding: 0
                  }}
                >
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading
                ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Authenticating...</>
                : '🔓 Access Admin Panel'}
            </button>
          </form>

          <div className="divider"><span>not an admin?</span></div>

          <Link to="/login" style={{ textDecoration: 'none' }}>
            <button className="btn btn-outline">← Back to Member Login</button>
          </Link>
        </div>
      </div>
    </div>
  );
}
