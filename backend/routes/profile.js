const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// ─── GET MY PROFILE ───────────────────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -otp');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── UPLOAD / UPDATE AVATAR ───────────────────────────────────────────────────
router.post('/avatar', protect, async (req, res) => {
  try {
    const { avatar } = req.body;

    if (!avatar) return res.status(400).json({ success: false, message: 'No image provided.' });

    // Validate it's a base64 image
    if (!avatar.startsWith('data:image/')) {
      return res.status(400).json({ success: false, message: 'Invalid image format.' });
    }

    // Check size — base64 string of 2MB image ≈ 2.7MB string
    const sizeInBytes = Buffer.byteLength(avatar, 'utf8');
    if (sizeInBytes > 3 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'Image too large. Max 2MB.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar },
      { new: true, select: '-password -otp' }
    );

    res.json({ success: true, message: 'Profile photo updated!', avatar: user.avatar });
  } catch (err) {
    console.error('Avatar upload error:', err);
    res.status(500).json({ success: false, message: 'Failed to upload photo.' });
  }
});

// ─── REMOVE AVATAR ────────────────────────────────────────────────────────────
router.delete('/avatar', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { avatar: null });
    res.json({ success: true, message: 'Profile photo removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── UPDATE PROFILE (name / phone) ───────────────────────────────────────────
router.patch('/update', protect, async (req, res) => {
  try {
    const { name, phone } = req.body;
    const updates = {};
    if (name && name.trim().length >= 2) updates.name = name.trim();
    if (phone && /^[6-9]\d{9}$/.test(phone)) updates.phone = phone.trim();

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'Nothing to update.' });
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, select: '-password -otp' });
    res.json({ success: true, message: 'Profile updated!', user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
