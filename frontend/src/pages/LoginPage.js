import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../utils/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setError('Please enter your email address.');

    setLoading(true);
    setError('');
    try {
      await login({ email: email.trim() });
      navigate('/verify-otp', { state: { email: email.trim().toLowerCase() } });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      {/* Brand Panel */}
      <div className="auth-brand">
        <div>
          <div className="brand-logo">💪GymApp</div>
          <div className="brand-tagline">Welcome Back!</div>
          <div style={{ marginTop: 48 }}>
            <p style={{ color: 'rgba(0,0,0,0.5)', fontSize: 14, lineHeight: 1.9, fontWeight: 500 }}>
              We use OTP-based login for maximum security.<br />
              No passwords to remember — just your email.
            </p>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="auth-panel">
        <div className="form-card">
          <h1>Login</h1>
          <p className="subtitle">
            Enter your registered email to get a one-time login code.
          </p>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div className="field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(''); }}
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading
                ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Sending OTP...</>
                : 'Send Login OTP →'}
            </button>
          </form>

          <div className="divider"><span>new here?</span></div>

          <Link to="/signup" style={{ textDecoration: 'none' }}>
            <button className="btn btn-outline">Create Account</button>
          </Link>

          {/* Admin Login */}
          <div style={{
            marginTop: 28,
            padding: '18px 20px',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: 1 }}>🔐 Admin Access</div>
              <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 3 }}>Manage members, classes & more</div>
            </div>
            <Link to="/admin/login" style={{ textDecoration: 'none', flexShrink: 0 }}>
              <button style={{
                background: 'var(--acid)',
                border: 'none',
                color: 'var(--black)',
                fontFamily: 'Barlow Condensed, sans-serif',
                fontWeight: 700,
                fontSize: 13,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                padding: '8px 16px',
                borderRadius: 6,
                cursor: 'pointer',
              }}>
                Admin Login
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
