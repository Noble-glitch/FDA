const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { User } = require('../models');
const { protect } = require('../middleware/auth');
const emailService = require('../services/email');
const { getLoginAccessError } = require('../utils/loginAccess');

const signToken = id => jwt.sign({ id }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES_IN || '7d'
});

const shouldRequireEmailVerification = () => process.env.EMAIL_VERIFICATION_MODE === 'live';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password required' });

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password')
      .populate('enrolledCourses', 'title slug color icon');
    if (!user || !await user.comparePassword(password))
      return res.status(401).json({ error: 'Invalid email or password' });

    const loginError = getLoginAccessError({
      userRole: user.role,
      requestedRole: role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
    });

    if (loginError) {
      return res.status(403).json({ error: loginError });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, countryCode } = req.body;
    if (!name || !email || !password || !phone)
      return res.status(400).json({ error: 'Name, email, password, and phone are required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail }).select('+emailVerificationToken +emailVerificationTokenExpires');
    const verificationToken = uuidv4();
    const tokenExpires = Date.now() + 24 * 60 * 60 * 1000;
    const liveVerification = shouldRequireEmailVerification();

    if (user) {
      if (user.role !== 'admin' && user.isEmailVerified === false && liveVerification) {
        user.name = name;
        user.password = password;
        user.phone = `${countryCode}${phone}`;
        user.emailVerificationToken = verificationToken;
        user.emailVerificationTokenExpires = tokenExpires;
        await user.save();
        await emailService.sendVerificationEmail({ user, token: verificationToken });
        return res.json({ success: true, message: 'Verification email resent. Check your inbox.' });
      }

      if (user.role !== 'admin' && !liveVerification) {
        user.name = name;
        user.password = password;
        user.phone = `${countryCode}${phone}`;
        user.isEmailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationTokenExpires = undefined;
        await user.save({ validateBeforeSave: false });
        return res.json({ success: true, message: 'Account ready for testing. You can sign in immediately.' });
      }

      return res.status(400).json({ error: 'Email already registered. Please login or use another email.' });
    }

    user = new User({
      name,
      email: normalizedEmail,
      password,
      phone: `${countryCode}${phone}`,
      role: 'student',
      isEmailVerified: !liveVerification,
      emailVerificationToken: liveVerification ? verificationToken : undefined,
      emailVerificationTokenExpires: liveVerification ? tokenExpires : undefined,
    });
    await user.save();

    if (liveVerification) {
      await emailService.sendVerificationEmail({ user, token: verificationToken });
      res.json({ success: true, message: 'Account created. Check your email to verify your account.' });
    } else {
      res.json({ success: true, message: 'Account created. Email verification is auto-enabled in test mode.' });
    }
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/verify-email
router.get('/verify-email', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: 'Verification token is required' });

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationTokenExpires: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ error: 'Verification link is invalid or has expired' });

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationTokenExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    console.error('Verify email error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('enrolledCourses', 'title slug color icon price duration')
      .populate('completedCourses', 'title slug');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/update-password
router.put('/update-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!await user.comparePassword(currentPassword))
      return res.status(401).json({ error: 'Current password incorrect' });
    user.password = newPassword;
    await user.save();
    const token = signToken(user._id);
    res.json({ token, message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/update-profile
router.put('/update-profile', protect, async (req, res) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id,
      { name, phone }, { new: true, runValidators: true }
    ).populate('enrolledCourses', 'title slug color icon');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
