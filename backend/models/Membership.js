const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: {
    id: { type: String, required: true },           // 'monthly','yearly','day','pt','online'
    name: { type: String, required: true },
    price: { type: Number, required: true },
    billingCycle: { type: String, enum: ['once','monthly','yearly'], required: true },
  },
  status: { type: String, enum: ['active','expired','cancelled','pending'], default: 'pending' },
  startDate: { type: Date },
  endDate: { type: Date },
  autoRenew: { type: Boolean, default: true },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },
  paymentMethod: { type: String },                  // 'card','upi','netbanking','wallet'
  amountPaid: { type: Number },
  currency: { type: String, default: 'INR' },
  receiptNumber: { type: String },
  createdAt: { type: Date, default: Date.now },
});

// Virtual: isActive
membershipSchema.virtual('isActive').get(function () {
  return this.status === 'active' && (!this.endDate || this.endDate > new Date());
});

membershipSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Membership', membershipSchema);
