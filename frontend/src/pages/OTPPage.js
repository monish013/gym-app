import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { verifyOTP, resendOTP } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60; // seconds
const MAX_RESENDS = 5;

export default function OTPPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useAuth();

  const email = location.state?.email;
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resendCount, setResendCount] = useState(0);
  const [otpExpiry, setOtpExpiry] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);

  const inputsRef = useRef([]);
  const timerRef = useRef(null);
  const expiryRef = useRef(null);

  // Redirect if no email
  useEffect(() => {
    if (!email) navigate('/signup');
  }, [email, navigate]);

  // Cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    timerRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [cooldown]);

  // OTP expiry countdown
  useEffect(() => {
    if (!otpExpiry) return;
    expiryRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.floor((new Date(otpExpiry) - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) clearInterval(expiryRef.current);
    }, 1000);
    return () => clearInterval(expiryRef.current);
  }, [otpExpiry]);

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError('');

    if (value && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) inputsRef.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) inputsRef.current[index + 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    const newOtp = [...otp];
    pasted.split('').forEach((ch, i) => { newOtp[i] = ch; });
    setOtp(newOtp);
    const nextEmpty = newOtp.findIndex(v => !v);
    inputsRef.current[nextEmpty === -1 ? OTP_LENGTH - 1 : nextEmpty]?.focus();
  };

  const handleVerify = useCallback(async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) return setError('Please enter all 6 digits.');
    setLoading(true);
    setError('');
    try {
      const res = await verifyOTP({ email, otp: code });
      loginUser(res.data.token, res.data.user);
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed.');
      setOtp(Array(OTP_LENGTH).fill(''));
      inputsRef.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }, [otp, email, loginUser, navigate]);

  // Auto-submit when all digits entered
  useEffect(() => {
    if (otp.every(d => d) && !loading) {
      handleVerify();
    }
  }, [otp, handleVerify, loading]);

  const handleResend = async () => {
    if (cooldown > 0 || resendCount >= MAX_RESENDS) return;
    setLoading(true);
    setError('');
    try {
      const res = await resendOTP({ email });
      setSuccess('New OTP sent to your email!');
      setCooldown(RESEND_COOLDOWN);
      setResendCount(prev => prev + 1);
      setOtpExpiry(res.data.otpExpiresAt);
      setOtp(Array(OTP_LENGTH).fill(''));
      inputsRef.current[0]?.focus();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      const waitSecs = err.response?.data?.waitSeconds;
      if (waitSecs) setCooldown(waitSecs);
      setError(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const maskedEmail = email
    ? email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(Math.min(b.length, 6)) + c)
    : '';

  return (
    <div className="auth-layout">
      <div className="auth-brand">
        <div>
          <div className="brand-logo">💪GymApp</div>
          <div className="brand-tagline">One step away</div>
          <div style={{ marginTop: 48, color: 'rgba(0,0,0,0.55)', fontSize: 15, lineHeight: 1.8, fontWeight: 500 }}>
            ✓ Secure OTP verification<br />
            ✓ 6-digit one-time password<br />
            ✓ Expires in 10 minutes<br />
            ✓ Up to 5 resend attempts
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="form-card">
          <h1>Verify OTP</h1>
          <p className="subtitle">
            We sent a 6-digit code to <strong style={{ color: '#e8ff00' }}>{maskedEmail}</strong>.
            Enter it below to activate your account.
          </p>

          {timeLeft !== null && timeLeft > 0 && (
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              ⏱ OTP expires in <strong>{formatTime(timeLeft)}</strong>
            </div>
          )}
          {timeLeft === 0 && (
            <div className="alert alert-error">OTP has expired. Please request a new one.</div>
          )}

          {error && <div className="alert alert-error">⚠ {error}</div>}
          {success && <div className="alert alert-success">✓ {success}</div>}

          <div className="otp-inputs" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => inputsRef.current[i] = el}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                className={digit ? 'filled' : ''}
                onChange={e => handleOtpChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                autoFocus={i === 0}
              />
            ))}
          </div>

          <button
            className="btn btn-primary"
            onClick={handleVerify}
            disabled={loading || otp.some(d => !d)}
          >
            {loading
              ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Verifying...</>
              : 'Verify & Continue →'}
          </button>

          {/* Resend OTP */}
          <div className="resend-row" style={{ marginTop: 24 }}>
            {resendCount >= MAX_RESENDS ? (
              <span style={{ color: 'var(--text-dim)' }}>
                Max resend attempts reached.{' '}
                <Link to="/signup" style={{ color: 'var(--acid)', textDecoration: 'none' }}>Start over</Link>
              </span>
            ) : cooldown > 0 ? (
              <span>
                Resend OTP in <span className="countdown">{cooldown}s</span>
                {resendCount > 0 && <span style={{ color: 'var(--text-dim)', marginLeft: 8 }}>({MAX_RESENDS - resendCount} left)</span>}
              </span>
            ) : (
              <span>
                Didn't receive the code?{' '}
                <button className="resend-btn" onClick={handleResend} disabled={loading}>
                  Resend OTP
                </button>
                {resendCount > 0 && <span style={{ color: 'var(--text-dim)', marginLeft: 8 }}>({MAX_RESENDS - resendCount} left)</span>}
              </span>
            )}
          </div>

          <div className="divider"><span>wrong email?</span></div>
          <Link to="/signup" style={{ textDecoration: 'none' }}>
            <button className="btn btn-outline">← Back to Signup</button>
          </Link>
        </div>
      </div>
    </div>
  );
}
