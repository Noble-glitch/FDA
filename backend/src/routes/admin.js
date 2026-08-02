// admin.js - Full admin management routes
const express = require('express');
const router  = express.Router();
const { User, Course, Payment, Session, Attendance, Progress, Recording, Certificate } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Apply auth to all admin routes
router.use(protect, adminOnly);

// ── Dashboard Stats ───────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [totalStudents, totalCourses, totalPayments, totalSessions, totalCertificates, totalAdmins, recentPayments, recentStudents] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Course.countDocuments({ isActive: true }),
      Payment.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Session.countDocuments(),
      require('../models').Certificate.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Payment.find({ status: 'success' }).populate('courses','title').populate('student','name email').sort('-createdAt').limit(5),
      User.find({ role: 'student' }).sort('-createdAt').limit(5).select('name email enrolledCourses createdAt'),
    ]);
    res.json({
      stats: {
        totalStudents,
        totalCourses,
        totalAdmins,
        totalRevenue: totalPayments[0]?.total || 0,
        totalSessions,
        totalCertificates,
      },
      recentPayments,
      recentStudents,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Courses Management ───────────────────────────────────────────
router.get('/courses', async (req, res) => {
  try {
    const courses = await Course.find({ isActive: true }).sort('order');
    res.json({ courses });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Students Management ───────────────────────────────────────────
router.get('/students', async (req, res) => {
  try {
    const { search, course, page = 1, limit = 20 } = req.query;
    const query = { role: 'student' };
    if (search) query.$or = [
      { name: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') }
    ];
    if (course) query.enrolledCourses = course;

    const [students, total] = await Promise.all([
      User.find(query).populate('enrolledCourses', 'title slug color')
        .sort('-createdAt').skip((page-1)*limit).limit(+limit),
      User.countDocuments(query)
    ]);
    res.json({ students, total, pages: Math.ceil(total/limit) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/students/:id', async (req, res) => {
  try {
    const student = await User.findById(req.params.id)
      .populate('enrolledCourses', 'title slug color')
      .populate('completedCourses', 'title');
    if (!student) return res.status(404).json({ error: 'Student not found' });
    const [progresses, attendance, payments] = await Promise.all([
      Progress.find({ student: student._id }).populate('course', 'title'),
      Attendance.find({ student: student._id }).populate('session','title scheduledAt').populate('course','title').sort('-createdAt').limit(20),
      Payment.find({ student: student._id, status: 'success' }).populate('courses','title'),
    ]);
    res.json({ student, progresses, attendance, payments });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Manually enrol student
router.post('/students/:id/enrol', async (req, res) => {
  try {
    const { courseId } = req.body;
    const student = await User.findById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    if (!student.enrolledCourses.map(c=>c.toString()).includes(courseId)) {
      student.enrolledCourses.push(courseId);
      await student.save({ validateBeforeSave: false });
      await Progress.findOneAndUpdate(
        { student: student._id, course: courseId },
        { student: student._id, course: courseId },
        { upsert: true }
      );
      await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    }
    res.json({ message: 'Student enrolled', student });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Remove student from course
router.delete('/students/:id/enrol/:courseId', async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, {
      $pull: { enrolledCourses: req.params.courseId }
    });
    res.json({ message: 'Student unenrolled from course' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Toggle student active status
router.patch('/students/:id/toggle', async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    student.isActive = !student.isActive;
    await student.save({ validateBeforeSave: false });
    res.json({ student });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Verify a student's email
router.patch('/students/:id/verify-email', async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ error: 'Student not found' });
    }
    student.isEmailVerified = true;
    student.emailVerificationToken = undefined;
    student.emailVerificationTokenExpires = undefined;
    await student.save({ validateBeforeSave: false });
    res.json({ student });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Verify all student emails (or selected student IDs)
router.patch('/students/verify-emails', async (req, res) => {
  try {
    const { studentIds } = req.body;
    const filter = { role: 'student' };
    if (Array.isArray(studentIds) && studentIds.length > 0) {
      filter._id = { $in: studentIds };
    }

    const result = await User.updateMany(filter, {
      $set: {
        isEmailVerified: true,
        emailVerificationToken: undefined,
        emailVerificationTokenExpires: undefined,
      },
    });

    res.json({ message: `Verified ${result.modifiedCount} student email(s)`, count: result.modifiedCount });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Create student manually
router.post('/students', async (req, res) => {
  try {
    const { name, email, phone, password, courses = [] } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password required' });
    }
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Email already in use' });
    }
    const student = await User.create({
      name,
      email,
      phone,
      password,
      role: 'student',
      isEmailVerified: process.env.EMAIL_VERIFICATION_MODE !== 'live',
      enrolledCourses: courses,
    });
    res.status(201).json({ student });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Update student details
router.put('/students/:id', async (req, res) => {
  try {
    const { name, email, phone, courses } = req.body;
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ error: 'Student not found' });
    }
    if (email && email !== student.email) {
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }
    if (name) student.name = name;
    if (email) student.email = email;
    if (phone) student.phone = phone;
    if (courses && Array.isArray(courses)) {
      student.enrolledCourses = courses;
    }
    await student.save({ validateBeforeSave: false });
    res.json({ student });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete student
router.delete('/students/:id', async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ error: 'Student not found' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Student deleted successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Payments ──────────────────────────────────────────────────────
router.get('/payments', async (req, res) => {
  try {
    const payments = await Payment.find({ status: 'success' })
      .populate('student', 'name email')
      .populate('courses', 'title')
      .sort('-createdAt');
    res.json({ payments });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Create Admin ──────────────────────────────────────────────────
router.post('/create-admin', async (req, res) => {
  try {
    const { name, email, password, adminLevel = 'student-manager', enrolledCourses = [] } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already in use' });
    
    // Validate adminLevel
    const validLevels = ['super', 'full', 'student-manager'];
    if (!validLevels.includes(adminLevel)) {
      return res.status(400).json({ error: 'Invalid admin level' });
    }

    if (adminLevel === 'student-manager' && (!Array.isArray(enrolledCourses) || enrolledCourses.length === 0)) {
      return res.status(400).json({ error: 'Student Manager must be assigned at least one course' });
    }
    
    const admin = await User.create({ 
      name,
      email,
      password,
      role: 'admin',
      adminLevel,
      enrolledCourses: adminLevel === 'student-manager' ? enrolledCourses : [],
    });
    res.status(201).json({ admin });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Session Attendance Overview ───────────────────────────────────
router.get('/sessions/:sessionId/attendance', async (req, res) => {
  try {
    const session = await Session.findById(req.params.sessionId).populate('course');
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const enrolledStudents = await User.find({
      enrolledCourses: session.course._id, role: 'student'
    }).select('name email');

    const attendance = await Attendance.find({ session: session._id });
    const attendanceMap = {};
    attendance.forEach(a => { attendanceMap[a.student.toString()] = a.status; });

    const result = enrolledStudents.map(s => ({
      student: s,
      status: attendanceMap[s._id.toString()] || 'absent',
    }));

    res.json({ session, attendance: result, total: enrolledStudents.length,
      present: attendance.filter(a => a.status==='present').length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Admin Management ──────────────────────────────────────────────
// Get all admins
router.get('/admins', async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' }).select('-password').sort('-createdAt');
    res.json({ admins, count: admins.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get specific admin
router.get('/admins/:id', async (req, res) => {
  try {
    const admin = await User.findById(req.params.id).select('-password');
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ error: 'Admin not found' });
    }
    res.json({ admin });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Update admin details
router.put('/admins/:id', async (req, res) => {
  try {
    const { name, email, adminLevel, enrolledCourses } = req.body;
    const admin = await User.findById(req.params.id);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ error: 'Admin not found' });
    }
    if (email && email !== admin.email) {
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }
    if (name) admin.name = name;
    if (email) admin.email = email;

    if (adminLevel) {
      const validLevels = ['super', 'full', 'student-manager'];
      if (!validLevels.includes(adminLevel)) {
        return res.status(400).json({ error: 'Invalid admin level' });
      }
      admin.adminLevel = adminLevel;
    }

    const effectiveLevel = adminLevel || admin.adminLevel;
    if (effectiveLevel === 'student-manager') {
      if (Array.isArray(enrolledCourses)) {
        admin.enrolledCourses = enrolledCourses;
      }
      if (!admin.enrolledCourses || admin.enrolledCourses.length === 0) {
        return res.status(400).json({ error: 'Student Manager must be assigned at least one course' });
      }
    } else {
      admin.enrolledCourses = [];
    }

    await admin.save();
    res.json({ admin: admin.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Change admin password
router.patch('/admins/:id/password', async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    const admin = await User.findById(req.params.id);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ error: 'Admin not found' });
    }
    admin.password = password;
    await admin.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get all certificates for admin
router.get('/certificates', async (req, res) => {
  try {
    const certificates = await Certificate.find()
      .populate('student', 'name email')
      .populate('course', 'title')
      .sort({ createdAt: -1 });
    res.json({ certificates });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Create certificate for student
router.post('/certificates', async (req, res) => {
  try {
    const { studentId, courseId, title, description } = req.body;

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ error: 'Student not found' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Check if certificate already exists
    let existingCert = await Certificate.findOne({ student: studentId, course: courseId, isValid: true });
    if (existingCert) {
      return res.status(400).json({ error: 'Certificate already exists for this student and course' });
    }

    // Generate unique certificate ID
    const certificateId = `EE-${require('uuid').v4().replace(/-/g,'').substring(0,8).toUpperCase()}`;
    const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify/${certificateId}`;

    // Generate QR code
    const QRCode = require('qrcode');
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 120, margin: 1,
      color: { dark: '#1a0533', light: '#ffffff' }
    });

    // Generate PDF certificate
    const PDFDocument = require('pdfkit');
    const path = require('path');
    const fs = require('fs');
    const CERT_DIR = path.join(__dirname, '../../uploads/certificates');
    fs.mkdirSync(CERT_DIR, { recursive: true });
    const filename = `cert_${certificateId}.pdf`;
    const filePath = path.join(CERT_DIR, filename);

    await new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      const W = doc.page.width;
      const H = doc.page.height;

      // ── Background ──────────────────────────────────────────────
      // Deep navy base
      doc.rect(0, 0, W, H).fill('#0a0a1a');

      // Gold border frame
      doc.rect(20, 20, W-40, H-40).lineWidth(3).strokeColor('#c9a227').stroke();
      doc.rect(28, 28, W-56, H-56).lineWidth(1).strokeColor('#c9a227').stroke();

      // Top accent bar
      doc.rect(0, 0, W, 8).fill('#c9a227');
      doc.rect(0, H-8, W, 8).fill('#c9a227');

      // Diagonal accent shapes
      doc.save();
      doc.moveTo(0, 0).lineTo(180, 0).lineTo(0, 180).fill('#1a0533');
      doc.moveTo(W, H).lineTo(W-180, H).lineTo(W, H-180).fill('#1a0533');
      doc.restore();

       // ── Logo placeholder text ───────────────────────────────────
       doc.fontSize(11).fillColor('#c9a227')
         .font('Helvetica-Bold')
         .text('FIRSTLINE DIGITAL ACADEMY', 50, 48, { align: 'left' });

      // ── CERTIFICATE OF COMPLETION ───────────────────────────────
      doc.fontSize(10).fillColor('#9b7d2e')
         .font('Helvetica')
         .text('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 0, 75, { align: 'center' });

      doc.fontSize(32).fillColor('#c9a227')
         .font('Helvetica-Bold')
         .text('CERTIFICATE', 0, 90, { align: 'center' });

      doc.fontSize(14).fillColor('#d4af6a')
         .font('Helvetica')
         .text('OF COMPLETION', 0, 128, { align: 'center', characterSpacing: 6 });

      doc.fontSize(10).fillColor('#9b7d2e')
         .text('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 0, 150, { align: 'center' });

      // This is to certify
      doc.fontSize(12).fillColor('#b0a090')
         .font('Helvetica')
         .text('This is to proudly certify that', 0, 170, { align: 'center' });

      // Student Name
      doc.fontSize(36).fillColor('#ffffff')
         .font('Helvetica-Bold')
         .text(student.name, 0, 192, { align: 'center' });

      // Underline
      const nameWidth = doc.widthOfString(student.name, { fontSize: 36 });
      const nameX = (W - Math.min(nameWidth, W-100)) / 2;
      doc.moveTo(nameX, 235).lineTo(W - nameX, 235)
         .lineWidth(1).strokeColor('#c9a227').stroke();

      // Has successfully completed
      doc.fontSize(12).fillColor('#b0a090')
         .font('Helvetica')
         .text('has successfully completed the', 0, 248, { align: 'center' });

      // Course Title
      doc.fontSize(22).fillColor('#c9a227')
         .font('Helvetica-Bold')
         .text(course.title, 0, 268, { align: 'center' });

      doc.fontSize(11).fillColor('#8a7a6a')
         .font('Helvetica')
         .text('2-Week Intensive Live Training Programme', 0, 296, { align: 'center' });

      // ── Bottom section ──────────────────────────────────────────
      // Issue date
      const dateStr = new Date().toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' });
      doc.fontSize(10).fillColor('#b0a090')
         .text(`Issued: ${dateStr}`, 60, H-90);

      // Certificate ID
      doc.fontSize(9).fillColor('#6a5a4a')
         .text(`Certificate ID: ${certificateId}`, 60, H-75);

      // Signature line
      doc.moveTo(W/2 - 80, H-90).lineTo(W/2 + 80, H-90)
         .lineWidth(1).strokeColor('#c9a227').stroke();
      doc.fontSize(10).fillColor('#b0a090')
         .text('Academy Director', W/2 - 50, H-78);
      doc.fontSize(9).fillColor('#6a5a4a')
        .text('FirstLine Digital Academy', W/2 - 30, H-66);

      // ── QR Code ─────────────────────────────────────────────────
      try {
        const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
        doc.image(qrBuffer, W-130, H-140, { width: 95 });
        doc.fontSize(7).fillColor('#6a5a4a')
           .text('Scan to verify', W-120, H-42);
      } catch (e) { /* QR rendering failed silently */ }

      // Verify URL text
      doc.fontSize(7).fillColor('#4a3a2a')
         .text(`Verify at: ${verifyUrl}`, 0, H-30, { align: 'center' });

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    });

    const certificate = new Certificate({
      student: studentId,
      course: courseId,
      title: title || `Certificate of Completion - ${course.title}`,
      description: description || `This certifies that ${student.name} has successfully completed the course ${course.title}.`,
      certificateId: certificateId,
      filePath,
      qrCodeUrl: qrDataUrl,
      verifyUrl,
    });

    await certificate.save();
    await certificate.populate('student', 'name email');
    await certificate.populate('course', 'title');

    // Add certificate to student's certificates array
    await User.findByIdAndUpdate(studentId, {
      $addToSet: { certificates: certificate._id }
    });

    res.json({ certificate });
  } catch (err) {
    console.error('Admin certificate creation error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Delete certificate
router.delete('/certificates/:id', async (req, res) => {
  try {
    const certificate = await Certificate.findById(req.params.id);
    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }
    
    await Certificate.findByIdAndDelete(req.params.id);
    res.json({ message: 'Certificate deleted successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Mark student course as completed and generate certificate
router.post('/students/:studentId/complete-course/:courseId', async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    // Check if student is enrolled
    const enrolled = student.enrolledCourses.map(c => c.toString()).includes(courseId);
    if (!enrolled) {
      return res.status(400).json({ error: 'Student is not enrolled in this course' });
    }
    
    // Check if already completed
    const alreadyCompleted = student.completedCourses.map(c => c.toString()).includes(courseId);
    if (alreadyCompleted) {
      return res.status(400).json({ error: 'Course already marked as completed' });
    }
    
    // Update student's completed courses
    await User.findByIdAndUpdate(studentId, {
      $addToSet: { completedCourses: courseId }
    });
    
    // Update or create progress record
    await Progress.findOneAndUpdate(
      { student: studentId, course: courseId },
      { 
        student: studentId, 
        course: courseId,
        isCompleted: true,
        completedAt: new Date(),
        percentComplete: 100
      },
      { upsert: true }
    );
    
    // Generate certificate automatically
    const { Certificate } = require('../models');
    const certId = `EE-${require('uuid').v4().replace(/-/g,'').substring(0,8).toUpperCase()}`;
    const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify/${certId}`;
    
    // Generate QR code
    const QRCode = require('qrcode');
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 120, margin: 1,
      color: { dark: '#1a0533', light: '#ffffff' }
    });
    
    // Generate PDF certificate
    const PDFDocument = require('pdfkit');
    const path = require('path');
    const fs = require('fs');
    const CERT_DIR = path.join(__dirname, '../../uploads/certificates');
    fs.mkdirSync(CERT_DIR, { recursive: true });
    const filename = `cert_${certId}.pdf`;
    const filePath = path.join(CERT_DIR, filename);
    
    await new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });
      
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);
      
      const W = doc.page.width;
      const H = doc.page.height;
      
      // Background
      doc.rect(0, 0, W, H).fill('#0a0a1a');
      doc.rect(20, 20, W-40, H-40).lineWidth(3).strokeColor('#c9a227').stroke();
      doc.rect(28, 28, W-56, H-56).lineWidth(1).strokeColor('#c9a227').stroke();
      
      // Top accent
      doc.rect(0, 0, W, 8).fill('#c9a227');
      doc.rect(0, H-8, W, 8).fill('#c9a227');
      
      // Logo
      doc.fontSize(11).fillColor('#c9a227').font('Helvetica-Bold').text('FIRSTLINE DIGITAL ACADEMY', 50, 48);
      
      // Certificate title
      doc.fontSize(10).fillColor('#9b7d2e').font('Helvetica').text('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 0, 75, { align: 'center' });
      doc.fontSize(32).fillColor('#c9a227').font('Helvetica-Bold').text('CERTIFICATE', 0, 90, { align: 'center' });
      doc.fontSize(14).fillColor('#d4af6a').font('Helvetica').text('OF COMPLETION', 0, 128, { align: 'center', characterSpacing: 6 });
      doc.fontSize(10).fillColor('#9b7d2e').text('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 0, 150, { align: 'center' });
      
      // Content
      doc.fontSize(12).fillColor('#b0a090').font('Helvetica').text('This is to certify that', 0, 170, { align: 'center' });
      doc.fontSize(36).fillColor('#ffffff').font('Helvetica-Bold').text(student.name, 0, 192, { align: 'center' });
      
      const nameWidth = doc.widthOfString(student.name, { fontSize: 36 });
      const nameX = (W - Math.min(nameWidth, W-100)) / 2;
      doc.moveTo(nameX, 235).lineTo(W - nameX, 235).lineWidth(1).strokeColor('#c9a227').stroke();
      
      doc.fontSize(12).fillColor('#b0a090').font('Helvetica').text('has successfully completed the', 0, 248, { align: 'center' });
      doc.fontSize(22).fillColor('#c9a227').font('Helvetica-Bold').text(course.title, 0, 268, { align: 'center' });
      doc.fontSize(11).fillColor('#8a7a6a').font('Helvetica').text('2-Week Intensive Live Training Programme', 0, 296, { align: 'center' });
      
      // Bottom section
      const dateStr = new Date().toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' });
      doc.fontSize(10).fillColor('#b0a090').text(`Issued: ${dateStr}`, 60, H-90);
      doc.fontSize(9).fillColor('#6a5a4a').text(`Certificate ID: ${certId}`, 60, H-75);
      
      doc.moveTo(W/2 - 80, H-90).lineTo(W/2 + 80, H-90).lineWidth(1).strokeColor('#c9a227').stroke();
      doc.fontSize(10).fillColor('#b0a090').text('Academy Director', W/2 - 50, H-78);
      doc.fontSize(9).fillColor('#6a5a4a').text('FirstLine Digital Academy', W/2 - 30, H-66);
      
      // QR Code
      try {
        const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
        doc.image(qrBuffer, W-130, H-140, { width: 95 });
        doc.fontSize(7).fillColor('#6a5a4a').text('Scan to verify', W-120, H-42);
      } catch (e) {}
      
      doc.fontSize(7).fillColor('#4a3a2a').text(`Verify at: ${verifyUrl}`, 0, H-30, { align: 'center' });
      
      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    });
    
    // Save certificate record
    const certificate = await Certificate.create({
      student: studentId,
      course: courseId,
      certificateId: certId,
      filePath,
      qrCodeUrl: qrDataUrl,
      verifyUrl,
    });
    
    // Add certificate to student's certificates
    await User.findByIdAndUpdate(studentId, {
      $addToSet: { certificates: certificate._id }
    });
    
    res.json({ 
      message: 'Course marked as completed and certificate generated',
      certificate,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        completedCourses: [...student.completedCourses.map(c => c.toString()), courseId],
        certificates: [...student.certificates.map(c => c.toString()), certificate._id.toString()]
      }
    });
  } catch (err) {
    console.error('Complete course error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Bulk add completed students
router.post('/students/bulk-complete', async (req, res) => {
  try {
    const { students } = req.body; // Array of { studentId, courseId }
    
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ error: 'Students array is required' });
    }
    
    const results = [];
    const errors = [];
    
    for (const { studentId, courseId } of students) {
      try {
        const student = await User.findById(studentId);
        if (!student || student.role !== 'student') {
          errors.push({ studentId, courseId, error: 'Student not found' });
          continue;
        }
        
        const course = await Course.findById(courseId);
        if (!course) {
          errors.push({ studentId, courseId, error: 'Course not found' });
          continue;
        }
        
        // Check enrollment
        const enrolled = student.enrolledCourses.map(c => c.toString()).includes(courseId);
        if (!enrolled) {
          errors.push({ studentId, courseId, error: 'Student not enrolled in course' });
          continue;
        }
        
        // Check if already completed
        const alreadyCompleted = student.completedCourses.map(c => c.toString()).includes(courseId);
        if (alreadyCompleted) {
          errors.push({ studentId, courseId, error: 'Course already completed' });
          continue;
        }
        
        // Update student's completed courses
        await User.findByIdAndUpdate(studentId, {
          $addToSet: { completedCourses: courseId }
        });
        
        // Update or create progress record
        await Progress.findOneAndUpdate(
          { student: studentId, course: courseId },
          { 
            student: studentId, 
            course: courseId,
            isCompleted: true,
            completedAt: new Date(),
            percentComplete: 100
          },
          { upsert: true }
        );
        
        // Generate certificate
        const certId = `EE-${require('uuid').v4().replace(/-/g,'').substring(0,8).toUpperCase()}`;
        const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify/${certId}`;
        
        // Generate QR code
        const QRCode = require('qrcode');
        const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
          width: 120, margin: 1,
          color: { dark: '#1a0533', light: '#ffffff' }
        });
        
        // Generate PDF certificate
        const PDFDocument = require('pdfkit');
        const path = require('path');
        const fs = require('fs');
        const CERT_DIR = path.join(__dirname, '../../uploads/certificates');
        fs.mkdirSync(CERT_DIR, { recursive: true });
        const filename = `cert_${certId}.pdf`;
        const filePath = path.join(CERT_DIR, filename);
        
        await new Promise((resolve, reject) => {
          const doc = new PDFDocument({
            layout: 'landscape',
            size: 'A4',
            margins: { top: 0, bottom: 0, left: 0, right: 0 }
          });
          
          const stream = fs.createWriteStream(filePath);
          doc.pipe(stream);
          
          const W = doc.page.width;
          const H = doc.page.height;
          
          // Background
          doc.rect(0, 0, W, H).fill('#0a0a1a');
          doc.rect(20, 20, W-40, H-40).lineWidth(3).strokeColor('#c9a227').stroke();
          doc.rect(28, 28, W-56, H-56).lineWidth(1).strokeColor('#c9a227').stroke();
          
          // Top accent
          doc.rect(0, 0, W, 8).fill('#c9a227');
          doc.rect(0, H-8, W, 8).fill('#c9a227');
          
          // Logo
          doc.fontSize(11).fillColor('#c9a227').font('Helvetica-Bold').text('FIRSTLINE DIGITAL ACADEMY', 50, 48);
          
          // Certificate title
          doc.fontSize(10).fillColor('#9b7d2e').font('Helvetica').text('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 0, 75, { align: 'center' });
          doc.fontSize(32).fillColor('#c9a227').font('Helvetica-Bold').text('CERTIFICATE', 0, 90, { align: 'center' });
          doc.fontSize(14).fillColor('#d4af6a').font('Helvetica').text('OF COMPLETION', 0, 128, { align: 'center', characterSpacing: 6 });
          doc.fontSize(10).fillColor('#9b7d2e').text('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 0, 150, { align: 'center' });
          
          // Content
          doc.fontSize(12).fillColor('#b0a090').font('Helvetica').text('This is to certify that', 0, 170, { align: 'center' });
          doc.fontSize(36).fillColor('#ffffff').font('Helvetica-Bold').text(student.name, 0, 192, { align: 'center' });
          
          const nameWidth = doc.widthOfString(student.name, { fontSize: 36 });
          const nameX = (W - Math.min(nameWidth, W-100)) / 2;
          doc.moveTo(nameX, 235).lineTo(W - nameX, 235).lineWidth(1).strokeColor('#c9a227').stroke();
          
          doc.fontSize(12).fillColor('#b0a090').font('Helvetica').text('has successfully completed the', 0, 248, { align: 'center' });
          doc.fontSize(22).fillColor('#c9a227').font('Helvetica-Bold').text(course.title, 0, 268, { align: 'center' });
          doc.fontSize(11).fillColor('#8a7a6a').font('Helvetica').text('2-Week Intensive Live Training Programme', 0, 296, { align: 'center' });
          
          // Bottom section
          const dateStr = new Date().toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' });
          doc.fontSize(10).fillColor('#b0a090').text(`Issued: ${dateStr}`, 60, H-90);
          doc.fontSize(9).fillColor('#6a5a4a').text(`Certificate ID: ${certId}`, 60, H-75);
          
          doc.moveTo(W/2 - 80, H-90).lineTo(W/2 + 80, H-90).lineWidth(1).strokeColor('#c9a227').stroke();
          doc.fontSize(10).fillColor('#b0a090').text('Academy Director', W/2 - 50, H-78);
          doc.fontSize(9).fillColor('#6a5a4a').text('FirstLine Digital Academy', W/2 - 30, H-66);
          
          // QR Code
          try {
            const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
            doc.image(qrBuffer, W-130, H-140, { width: 95 });
            doc.fontSize(7).fillColor('#6a5a4a').text('Scan to verify', W-120, H-42);
          } catch (e) {}
          
          doc.fontSize(7).fillColor('#4a3a2a').text(`Verify at: ${verifyUrl}`, 0, H-30, { align: 'center' });
          
          doc.end();
          stream.on('finish', resolve);
          stream.on('error', reject);
        });
        
        // Save certificate record
        const certificate = await Certificate.create({
          student: studentId,
          course: courseId,
          certificateId: certId,
          filePath,
          qrCodeUrl: qrDataUrl,
          verifyUrl,
        });
        
        // Add certificate to student's certificates
        await User.findByIdAndUpdate(studentId, {
          $addToSet: { certificates: certificate._id }
        });
        
        results.push({
          studentId,
          courseId,
          studentName: student.name,
          courseTitle: course.title,
          certificateId: cert.certificateId
        });
        
      } catch (err) {
        errors.push({ studentId, courseId, error: err.message });
      }
    }
    
    res.json({
      message: `Processed ${students.length} students`,
      successful: results.length,
      failed: errors.length,
      results,
      errors
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
