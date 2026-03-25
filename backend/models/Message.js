const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null = community post
  type:      { type: String, enum: ['community', 'dm'], default: 'community' },
  content:   { type: String, required: true, maxlength: 1000 },
  isBlocked: { type: Boolean, default: false },   // flagged by content filter
  blockReason: { type: String },
  likes:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  replyTo:   { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  edited:    { type: Boolean, default: false },
  deleted:   { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ type: 1, createdAt: -1 });
messageSchema.index({ sender: 1, receiver: 1 });

module.exports = mongoose.model('Message', messageSchema);
