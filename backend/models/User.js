const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian phone number']
  },
  password: {
    type: String,
    default: null
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  otp: {
    code: { type: String, default: null },
    expiresAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: null }
  },
  avatar: {
    type: String,        // base64 data URL e.g. "data:image/jpeg;base64,..."
    default: null
  },
  membershipStatus: { type: String, enum: ['active','inactive'], default: 'inactive' },
  activePlan:       { type: String, default: null },
  membershipExpiry: { type: Date,   default: null },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate OTP
userSchema.methods.generateOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresMinutes = parseInt(process.env.OTP_EXPIRES_MINUTES) || 10;
  this.otp = {
    code: otp,
    expiresAt: new Date(Date.now() + expiresMinutes * 60 * 1000),
    attempts: 0,
    lastSentAt: new Date()
  };
  return otp;
};

// Verify OTP
userSchema.methods.verifyOTP = function (inputOtp) {
  if (!this.otp.code) return { valid: false, message: 'No OTP found. Please request a new one.' };
  if (this.otp.attempts >= 5) return { valid: false, message: 'Too many attempts. Please request a new OTP.' };
  if (new Date() > this.otp.expiresAt) return { valid: false, message: 'OTP has expired. Please request a new one.' };
  if (this.otp.code !== inputOtp) {
    this.otp.attempts += 1;
    return { valid: false, message: `Incorrect OTP. ${5 - this.otp.attempts} attempts remaining.` };
  }
  return { valid: true };
};

// Clear OTP
userSchema.methods.clearOTP = function () {
  this.otp = { code: null, expiresAt: null, attempts: 0, lastSentAt: null };
};

module.exports = mongoose.model('User', userSchema);
