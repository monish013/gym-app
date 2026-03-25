const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { sendOTPEmail } = require('../utils/emailService');
const { protect, adminOnly, signToken } = require('../middleware/auth');

// Rate limiters
const signupLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { success: false, message: 'Too many signup attempts. Try again in 15 minutes.' } });
const otpLimiter = rateLimit({ windowMs: 5 * 60 * 1000, max: 5, message: { success: false, message: 'Too many OTP requests. Try again in 5 minutes.' } });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' } });

// ─── SIGNUP ───────────────────────────────────────────────────────────────────
router.post('/signup', signupLimiter, async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Name, email, and phone are required.' });
    }

    // Check if already registered and verified
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser && existingUser.isVerified) {
      return res.status(409).json({ success: false, message: 'Email already registered. Please log in.' });
    }

    let user;
    if (existingUser && !existingUser.isVerified) {
      // Update unverified user
      existingUser.name = name;
      existingUser.phone = phone;
      user = existingUser;
    } else {
      user = new User({ name, email: email.toLowerCase(), phone });
    }

    const otp = user.generateOTP();
    await user.save();

    // Send OTP email
    try {
      await sendOTPEmail({ to: user.email, name: user.name, otp });
    } catch (emailError) {
      console.error('Email send error:', emailError);
      return res.status(500).json({ success: false, message: 'Failed to send OTP email. Check email config.' });
    }

    res.status(201).json({
      success: true,
      message: `OTP sent to ${email}. Please verify your account.`,
      email: user.email,
      otpExpiresAt: user.otp.expiresAt
    });
  } catch (error) {
    console.error('Signup error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Email already in use.' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─── LOGIN (existing verified users) ─────────────────────────────────────────
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email. Please sign up first.' });
    }

    if (!user.isVerified) {
      return res.status(400).json({ success: false, message: 'Account not verified. Please sign up again to get a new OTP.' });
    }

    // Cooldown check for resend
    if (user.otp.lastSentAt) {
      const secondsSince = (Date.now() - new Date(user.otp.lastSentAt).getTime()) / 1000;
      if (secondsSince < 60) {
        const wait = Math.ceil(60 - secondsSince);
        return res.status(429).json({ success: false, message: `Please wait ${wait} seconds before requesting a new OTP.`, waitSeconds: wait });
      }
    }

    const otp = user.generateOTP();
    await user.save();

    try {
      await sendOTPEmail({ to: user.email, name: user.name, otp });
    } catch (emailError) {
      console.error('Email send error:', emailError);
      return res.status(500).json({ success: false, message: 'Failed to send OTP email. Check email config.' });
    }

    res.json({
      success: true,
      message: `OTP sent to ${user.email}. Please check your inbox.`,
      email: user.email,
      otpExpiresAt: user.otp.expiresAt
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─── VERIFY OTP ───────────────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const result = user.verifyOTP(otp.trim());
    if (!result.valid) {
      await user.save();
      return res.status(400).json({ success: false, message: result.message });
    }

    user.isVerified = true;
    user.clearOTP();
    await user.save();

    const token = signToken({ id: user._id, role: user.role });

    res.json({
      success: true,
      message: 'Email verified successfully! Welcome to GymApp.',
      token,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role }
    });
  } catch (error) {
    console.error('OTP verify error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── RESEND OTP ───────────────────────────────────────────────────────────────
router.post('/resend-otp', otpLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.isVerified) return res.status(400).json({ success: false, message: 'Account already verified.' });

    // Cooldown check: 60 seconds
    if (user.otp.lastSentAt) {
      const secondsSinceLastSent = (Date.now() - new Date(user.otp.lastSentAt).getTime()) / 1000;
      if (secondsSinceLastSent < 60) {
        const waitSeconds = Math.ceil(60 - secondsSinceLastSent);
        return res.status(429).json({
          success: false,
          message: `Please wait ${waitSeconds} seconds before requesting a new OTP.`,
          waitSeconds
        });
      }
    }

    const otp = user.generateOTP();
    await user.save();

    try {
      await sendOTPEmail({ to: user.email, name: user.name, otp, isResend: true });
    } catch (emailError) {
      return res.status(500).json({ success: false, message: 'Failed to send OTP. Check email config.' });
    }

    res.json({
      success: true,
      message: `New OTP sent to ${email}.`,
      otpExpiresAt: user.otp.expiresAt
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── ADMIN LOGIN ──────────────────────────────────────────────────────────────
router.post('/admin/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (email.toLowerCase() !== adminEmail.toLowerCase() || password !== adminPassword) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials.' });
    }

    const token = signToken({ email: adminEmail, role: 'admin', isAdmin: true });

    res.json({
      success: true,
      message: 'Admin login successful.',
      token,
      user: { id: 'admin', name: 'Administrator', email: adminEmail, role: 'admin' }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET ME ───────────────────────────────────────────────────────────────────
router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

// ─── LOGOUT (client-side, just for completeness) ──────────────────────────────
router.post('/logout', protect, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
});

module.exports = router;
