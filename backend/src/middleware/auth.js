const jwt = require('jsonwebtoken');
const { User } = require('../models');

// ── Verify JWT ────────────────────────────────────────────────────
exports.protect = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer '))
      return res.status(401).json({ error: 'Not authorised — no token' });

    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive)
      return res.status(401).json({ error: 'User not found or deactivated' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// ── Admin only ────────────────────────────────────────────────────
exports.adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin')
    return res.status(403).json({ error: 'Admin access required' });
  next();
};

// ── Check course enrollment ───────────────────────────────────────
exports.enrolledIn = (courseIdParam = 'courseId') => (req, res, next) => {
  const courseId = req.params[courseIdParam] || req.body.courseId;
  const isAdmin  = req.user.role === 'admin';
  const enrolled = req.user.enrolledCourses.some(c => c.toString() === courseId);
  if (!isAdmin && !enrolled)
    return res.status(403).json({ error: 'You are not enrolled in this course' });
  next();
};

// ── Paystack webhook verification ─────────────────────────────────
exports.verifyPaystackWebhook = (req, res, next) => {
  const crypto = require('crypto');
  const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(req.body).digest('hex');
  if (hash !== req.headers['x-paystack-signature'])
    return res.status(400).json({ error: 'Invalid webhook signature' });
  req.body = JSON.parse(req.body);
  next();
};
