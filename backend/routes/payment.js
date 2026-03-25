const express  = require('express');
const router   = express.Router();
const crypto   = require('crypto');
const Membership = require('../models/Membership');
const User       = require('../models/User');
const { protect } = require('../middleware/auth');

// ── Check if real Razorpay keys are present ───────────────────────────────────
const isDummyMode = () => {
  const key = process.env.RAZORPAY_KEY_ID || '';
  return !key.startsWith('rzp_');
};

let _razorpay = null;
const getRazorpay = () => {
  if (!_razorpay) {
    const Razorpay = require('razorpay');
    _razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return _razorpay;
};

const PLAN_CONFIG = {
  day:     { name:'Day Pass',           price:299,  billingCycle:'once',    days:1   },
  monthly: { name:'Monthly Plan',       price:1299, billingCycle:'monthly', days:30  },
  yearly:  { name:'Annual Plan',        price:8988, billingCycle:'yearly',  days:365 },
  pt:      { name:'Personal Training',  price:3999, billingCycle:'monthly', days:30  },
  online:  { name:'Online Only',        price:499,  billingCycle:'monthly', days:30  },
};

// ─── KEY / MODE CHECK ─────────────────────────────────────────────────────────
router.get('/key', protect, (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  res.json({
    success:    true,
    keyId,
    configured: keyId.startsWith('rzp_'),
    dummyMode:  isDummyMode(),
  });
});

// ─── CREATE ORDER ─────────────────────────────────────────────────────────────
router.post('/create-order', protect, async (req, res) => {
  try {
    const { planId, billingCycle, addonPlanId } = req.body;
    if (!PLAN_CONFIG[planId]) return res.status(400).json({ success: false, message: 'Invalid plan.' });

    const plan  = PLAN_CONFIG[planId];
    let price   = plan.price;
    let days    = plan.days;
    let planName = plan.name;

    if (billingCycle === 'yearly' && plan.billingCycle === 'monthly') {
      price = Math.round(plan.price * 10);
      days  = 365;
    }
    if (addonPlanId && PLAN_CONFIG[addonPlanId]) {
      const addon = PLAN_CONFIG[addonPlanId];
      price    += billingCycle === 'yearly' ? Math.round(addon.price * 10) : addon.price;
      planName  = `${plan.name} + ${addon.name}`;
    }

    const receiptId = `rcpt_${Date.now()}`.slice(0, 40);

    // ── DUMMY MODE: skip Razorpay, return a fake order ──────────────────────
    if (isDummyMode()) {
      const membership = await Membership.create({
        user:     req.user._id,
        plan:     { id: planId, name: planName, price, billingCycle: billingCycle || plan.billingCycle },
        status:   'pending',
        razorpayOrderId: `dummy_order_${Date.now()}`,
        amountPaid:      price,
        receiptNumber:   receiptId,
      });

      return res.json({
        success:      true,
        dummyMode:    true,
        membershipId: membership._id,
        planName,
        amount:       price * 100,
        orderId:      membership.razorpayOrderId,
      });
    }

    // ── REAL RAZORPAY ────────────────────────────────────────────────────────
    const order = await getRazorpay().orders.create({
      amount:   price * 100,
      currency: 'INR',
      receipt:  receiptId,
      notes:    { userId: req.user._id.toString(), planId, billingCycle },
    });

    const membership = await Membership.create({
      user:     req.user._id,
      plan:     { id: planId, name: planName, price, billingCycle: billingCycle || plan.billingCycle },
      status:   'pending',
      razorpayOrderId: order.id,
      amountPaid:      price,
      receiptNumber:   receiptId,
    });

    res.json({
      success:      true,
      dummyMode:    false,
      orderId:      order.id,
      amount:       order.amount,
      currency:     order.currency,
      membershipId: membership._id,
      keyId:        process.env.RAZORPAY_KEY_ID,
      planName,
      userEmail:    req.user.email,
      userName:     req.user.name,
      userPhone:    req.user.phone || '',
    });
  } catch (err) {
    console.error('Create order error:', err?.error || err.message);
    res.status(500).json({ success: false, message: err?.error?.description || 'Order creation failed.' });
  }
});

// ─── VERIFY PAYMENT (real Razorpay) ──────────────────────────────────────────
router.post('/verify', protect, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, membershipId } = req.body;

    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }

    return await activateMembership(membershipId, req.user._id, razorpay_payment_id, 'razorpay', res);
  } catch (err) {
    console.error('Verify error:', err);
    res.status(500).json({ success: false, message: 'Verification failed.' });
  }
});

// ─── DUMMY CONFIRM (no real payment) ─────────────────────────────────────────
router.post('/dummy-confirm', protect, async (req, res) => {
  try {
    const { membershipId, method = 'dummy' } = req.body;
    return await activateMembership(membershipId, req.user._id, `dummy_pay_${Date.now()}`, method, res);
  } catch (err) {
    console.error('Dummy confirm error:', err);
    res.status(500).json({ success: false, message: 'Confirmation failed.' });
  }
});

// ─── SHARED: activate membership ─────────────────────────────────────────────
async function activateMembership(membershipId, userId, paymentId, method, res) {
  const membership = await Membership.findById(membershipId);
  if (!membership) return res.status(404).json({ success: false, message: 'Membership not found.' });

  const now     = new Date();
  const days    = PLAN_CONFIG[membership.plan.id]?.days || 30;
  const endDate = new Date(now.getTime() + days * 86400000);

  membership.status            = 'active';
  membership.startDate         = now;
  membership.endDate           = endDate;
  membership.razorpayPaymentId = paymentId;
  membership.paymentMethod     = method;
  await membership.save();

  await User.findByIdAndUpdate(userId, {
    membershipStatus: 'active',
    activePlan:       membership.plan.id,
    membershipExpiry: endDate,
  });

  return res.json({
    success:    true,
    message:    'Membership activated!',
    membership: {
      plan:      membership.plan.name,
      status:    'active',
      startDate: membership.startDate,
      endDate:   membership.endDate,
      paymentId,
    },
  });
}

// ─── MY MEMBERSHIP ────────────────────────────────────────────────────────────
router.get('/my-membership', protect, async (req, res) => {
  try {
    const membership = await Membership.findOne({ user: req.user._id, status: 'active' }).sort({ createdAt: -1 });
    const history    = await Membership.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10);
    res.json({ success: true, membership, history });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;