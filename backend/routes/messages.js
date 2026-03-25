const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { checkContent } = require('../utils/contentFilter');
const rateLimit = require('express-rate-limit');

const msgLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, message: { success: false, message: 'Too many messages. Slow down.' } });

// ─── COMMUNITY FEED ───────────────────────────────────────────────────────────
router.get('/community', protect, async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const messages = await Message.find({ type: 'community', deleted: false, isBlocked: false })
      .populate('sender', 'name email')
      .populate('replyTo', 'content sender')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json({ success: true, messages: messages.reverse() });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── POST TO COMMUNITY ────────────────────────────────────────────────────────
router.post('/community', protect, msgLimiter, async (req, res) => {
  try {
    const { content, replyTo } = req.body;
    const check = checkContent(content);

    if (check.blocked) {
      return res.status(400).json({
        success: false,
        message: `Message blocked: ${check.reason}`,
        blocked: true,
      });
    }

    const msg = await Message.create({
      sender: req.user._id,
      type: 'community',
      content: check.cleaned,
      replyTo: replyTo || null,
    });

    const populated = await msg.populate('sender', 'name email');
    res.status(201).json({ success: true, message: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── LIKE / UNLIKE COMMUNITY POST ─────────────────────────────────────────────
router.post('/community/:id/like', protect, async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found.' });

    const idx = msg.likes.indexOf(req.user._id);
    if (idx > -1) msg.likes.splice(idx, 1);
    else msg.likes.push(req.user._id);
    await msg.save();

    res.json({ success: true, likes: msg.likes.length, liked: idx === -1 });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── DELETE OWN POST ──────────────────────────────────────────────────────────
router.delete('/community/:id', protect, async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ success: false });
    if (msg.sender.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    msg.deleted = true;
    await msg.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET DM CONVERSATION ──────────────────────────────────────────────────────
router.get('/dm/:userId', protect, async (req, res) => {
  try {
    const otherId = req.params.userId;
    const messages = await Message.find({
      type: 'dm',
      deleted: false,
      $or: [
        { sender: req.user._id, receiver: otherId },
        { sender: otherId, receiver: req.user._id },
      ],
    })
      .populate('sender', 'name email')
      .sort({ createdAt: 1 })
      .limit(100);

    res.json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── SEND DM ──────────────────────────────────────────────────────────────────
router.post('/dm/:userId', protect, msgLimiter, async (req, res) => {
  try {
    const { content } = req.body;
    const receiverId = req.params.userId;

    // Can't DM yourself
    if (receiverId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You can't message yourself." });
    }

    const receiver = await User.findById(receiverId).select('name email');
    if (!receiver) return res.status(404).json({ success: false, message: 'User not found.' });

    const check = checkContent(content);
    if (check.blocked) {
      return res.status(400).json({
        success: false,
        message: `Message blocked: ${check.reason}`,
        blocked: true,
      });
    }

    const msg = await Message.create({
      sender: req.user._id,
      receiver: receiverId,
      type: 'dm',
      content: check.cleaned,
    });

    const populated = await msg.populate('sender', 'name email');
    res.status(201).json({ success: true, message: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET DM CONTACTS (users I've messaged / been messaged by) ─────────────────
router.get('/dm-contacts', protect, async (req, res) => {
  try {
    const msgs = await Message.find({
      type: 'dm',
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    }).sort({ createdAt: -1 });

    const contactIds = new Set();
    for (const m of msgs) {
      const other = m.sender.toString() === req.user._id.toString() ? m.receiver : m.sender;
      if (other) contactIds.add(other.toString());
    }

    const contacts = await User.find({ _id: { $in: [...contactIds] } }).select('name email');
    res.json({ success: true, contacts });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET ALL MEMBERS (for starting new DM) ───────────────────────────────────
router.get('/members', protect, async (req, res) => {
  try {
    const members = await User.find({
      _id: { $ne: req.user._id },
      role: 'user',
      isVerified: true,
    }).select('name email').limit(50);
    res.json({ success: true, members });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
