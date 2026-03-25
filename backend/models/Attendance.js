const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  checkIn: { type: Date },
  checkOut: { type: Date },
  type: { type: String, enum: ['gym','class','online'], default: 'gym' },
  className: { type: String },                       // if type === 'class'
  durationMinutes: { type: Number },
  notes: { type: String },
  markedBy: { type: String, enum: ['self','admin'], default: 'self' },
});

// Compound index — one gym entry per user per day
attendanceSchema.index({ user: 1, date: 1, type: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
