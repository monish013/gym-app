const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema({
  user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date:   { type: Date, required: true },
  weight: { type: Number },
  chest:  { type: Number },
  waist:  { type: Number },
  hips:   { type: Number },
  bicep:  { type: Number },
  note:   { type: String, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
});

progressLogSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('ProgressLog', progressLogSchema);
