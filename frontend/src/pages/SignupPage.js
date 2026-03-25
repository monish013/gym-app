import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signup } from '../utils/api';

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      return setError('All fields are required.');
    }
    setLoading(true);
    try {
      await signup(form);
      navigate('/verify-otp', { state: { email: form.email.toLowerCase() } });
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Try again.');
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
          <div className="brand-tagline">Train. Grow. Dominate.</div>
          <div className="brand-stats">
            <div className="brand-stat">
              <span className="brand-stat-num">500+</span>
              <span className="brand-stat-label">Members</span>
            </div>
            <div className="brand-stat">
              <span className="brand-stat-num">24/7</span>
              <span className="brand-stat-label">Access</span>
            </div>
            <div className="brand-stat">
              <span className="brand-stat-num">50+</span>
              <span className="brand-stat-label">Classes</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="auth-panel">
        <div className="form-card">
          <h1>Create Account</h1>
          <p className="subtitle">Join GymApp and take control of your fitness journey.</p>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div className="field">
              <label>Full Name</label>
              <input
                name="name"
                type="text"
                placeholder="John Doe"
                value={form.name}
                onChange={handleChange}
                autoFocus
              />
            </div>
            <div className="field">
              <label>Email Address</label>
              <input
                name="email"
                type="email"
                placeholder="john@example.com"
                value={form.email}
                onChange={handleChange}
              />
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input
                name="phone"
                type="tel"
                placeholder="9876543210"
                value={form.phone}
                onChange={handleChange}
                maxLength={10}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Sending OTP...</> : 'Create Account →'}
            </button>
          </form>

          <div className="divider"><span>already a member?</span></div>

          <Link to="/login" style={{ textDecoration: 'none' }}>
            <button className="btn btn-outline">Existing User? Login</button>
          </Link>
        </div>
      </div>
    </div>
  );
}
