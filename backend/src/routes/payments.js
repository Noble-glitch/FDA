const express  = require('express');
const router   = express.Router();
const axios    = require('axios');
const { v4: uuidv4 } = require('uuid');
const multer   = require('multer');
const path     = require('path');
const { User, Course, Payment, Progress } = require('../models');
const { protect, verifyPaystackWebhook } = require('../middleware/auth');
const emailService = require('../services/email');

const PAYSTACK_BASE = 'https://api.paystack.co';
const headers = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` });

// Configure multer for avatar upload
const fs = require('fs');
const avatarDir = path.join(__dirname, '../uploads/avatars');
if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarDir),
  filename: (req, file, cb) => cb(null, `temp-${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

// POST /api/payments/upload-avatar
// Temporary avatar upload for registration
router.post('/upload-avatar', upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ avatarPath: req.file.path });
  } catch (err) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

// POST /api/payments/initialize
// Called from checkout — creates a Paystack payment session
router.post('/initialize', async (req, res) => {
  try {
    const { email, name, phone, courseIds, totalPrice, discount, avatarPath } = req.body;
    if (!email || !name || !courseIds?.length)
      return res.status(400).json({ error: 'Email, name and courses required' });

    const courses = await Course.find({ _id: { $in: courseIds }, isActive: true });
    if (!courses.length)
      return res.status(404).json({ error: 'No valid courses found' });

    const amount = totalPrice * 100; // Paystack uses kobo, totalPrice is already discounted
    const reference = `EE-${uuidv4().replace(/-/g,'').substring(0,12).toUpperCase()}`;

    // Save pending payment with avatar path
    await Payment.create({
      email, name, courses: courses.map(c => c._id),
      amount: totalPrice,
      discount: discount || 0,
      reference,
      metadata: { name, phone, courseIds, courseNames: courses.map(c => c.title), avatarPath, totalPrice, discount }
    });

    // Initialize with Paystack
    const { data } = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, {
      email, amount, reference,
      callback_url: `${process.env.FRONTEND_URL}/payment/verify`,
      metadata: {
        custom_fields: [
          { display_name: 'Student Name', variable_name: 'name', value: name },
          { display_name: 'Phone',        variable_name: 'phone', value: phone || '' },
          { display_name: 'Courses',      variable_name: 'courses', value: courses.map(c=>c.title).join(', ') },
        ],
        courseIds: courses.map(c => c._id.toString()),
        reference,
      }
    }, { headers: headers() });

    res.json({
      authorizationUrl: data.data.authorization_url,
      reference: data.data.reference,
      amount: totalPrice,
      discount: discount || 0,
      courses: courses.map(c => ({ _id: c._id, title: c.title })),
    });
  } catch (err) {
    console.error('Payment init error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Payment initialization failed' });
  }
});

// GET /api/payments/verify/:reference
// Called after redirect from Paystack
router.get('/verify/:reference', async (req, res) => {
  try {
    const { reference } = req.params;
    const payment = await Payment.findOne({ reference }).populate('courses');
    if (!payment) return res.status(404).json({ error: 'Payment record not found' });
    if (payment.status === 'success') return res.json({ payment, alreadyVerified: true });

    const { data } = await axios.get(`${PAYSTACK_BASE}/transaction/verify/${reference}`, { headers: headers() });
    if (data.data.status !== 'success')
      return res.status(400).json({ error: 'Payment not successful', status: data.data.status });

    // Activate account
    await activateStudentAccount(payment);
    res.json({ success: true, message: 'Payment verified — account activated!' });
  } catch (err) {
    console.error('Verify error:', err.message);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// POST /api/payments/webhook
// Paystack sends event here — most reliable method
router.post('/webhook', verifyPaystackWebhook, async (req, res) => {
  try {
    const event = req.body;
    if (event.event === 'charge.success') {
      const { reference } = event.data;
      const payment = await Payment.findOne({ reference });
      if (payment && payment.status !== 'success') {
        payment.paystackRef = event.data.id;
        await activateStudentAccount(payment);
      }
    }
    res.sendStatus(200);
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.sendStatus(500);
  }
});

// ── Helper: Activate student after payment ────────────────────────
async function activateStudentAccount(payment) {
  const { email, name, courses } = payment;
  const { avatarPath } = payment.metadata;

  // Find or create student
  let user = await User.findOne({ email });
  const isNew = !user;
  const tempPassword = isNew ? generatePassword() : null;

  if (isNew) {
    user = await User.create({ 
      name, 
      email, 
      password: tempPassword, 
      role: 'student',
      isEmailVerified: true,
      avatar: avatarPath ? avatarPath.replace('temp-', '') : null // Remove temp- prefix
    });
  }

  // Move avatar from temp to permanent if exists
  if (avatarPath && isNew) {
    const fs = require('fs');
    const path = require('path');
    const tempPath = avatarPath;
    const finalPath = path.join(__dirname, '../uploads/avatars', path.basename(avatarPath).replace('temp-', ''));
    try {
      fs.renameSync(tempPath, finalPath);
      user.avatar = `/uploads/avatars/${path.basename(finalPath)}`;
      await user.save({ validateBeforeSave: false });
    } catch (err) {
      console.error('Avatar move error:', err);
    }
  }

  // Add courses (avoid duplicates)
  const newCourses = courses.filter(c =>
    !user.enrolledCourses.map(e => e.toString()).includes(c.toString())
  );
  user.enrolledCourses.push(...newCourses);
  await user.save({ validateBeforeSave: false });

  // Create progress records
  for (const courseId of newCourses) {
    const sessions = await require('../models').Session.countDocuments({ course: courseId });
    await Progress.findOneAndUpdate(
      { student: user._id, course: courseId },
      { student: user._id, course: courseId, totalSessions: sessions },
      { upsert: true, new: true }
    );
    // Update enrolled count
    await require('../models').Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
  }

  // Update payment record
  payment.student  = user._id;
  payment.status   = 'success';
  payment.verifiedAt = new Date();
  await payment.save();

  // Send welcome email
  await emailService.sendWelcomeEmail({ user, courses, isNew, tempPassword });

  return user;
}

function generatePassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// GET /api/payments/history (student)
router.get('/history', protect, async (req, res) => {
  try {
    const payments = await Payment.find({ student: req.user._id, status: 'success' })
      .populate('courses', 'title slug').sort('-createdAt');
    res.json({ payments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
