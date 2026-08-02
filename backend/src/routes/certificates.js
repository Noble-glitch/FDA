const express   = require('express');
const router    = express.Router();
const PDFDocument = require('pdfkit');
const QRCode    = require('qrcode');
const path      = require('path');
const fs        = require('fs');
const { v4: uuidv4 } = require('uuid');
const { Certificate, User, Course, Progress } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');

const CERT_DIR = path.join(__dirname, '../../uploads/certificates');
fs.mkdirSync(CERT_DIR, { recursive: true });

// POST /api/certificates/generate/:courseId
// Student requests certificate after completing course
router.post('/generate/:courseId', protect, async (req, res) => {
  try {
    const { courseId } = req.params;
    const student = req.user;

    // Check enrollment
    const enrolled = student.enrolledCourses.map(c => c.toString());
    if (!enrolled.includes(courseId))
      return res.status(403).json({ error: 'Not enrolled in this course' });

    // Check completion (≥80% attendance)
    const progress = await Progress.findOne({ student: student._id, course: courseId });
    if (!progress || !progress.isCompleted)
      return res.status(400).json({ error: 'Course not yet completed. Minimum 80% attendance required.' });

    // Check if certificate already exists
    let cert = await Certificate.findOne({ student: student._id, course: courseId, isValid: true });
    if (cert) {
      return res.json({ certificate: cert, alreadyExists: true });
    }

    const course     = await Course.findById(courseId);
    const certId     = `EE-${uuidv4().replace(/-/g,'').substring(0,8).toUpperCase()}`;
    const verifyUrl  = `${process.env.FRONTEND_URL}/verify/${certId}`;
    const filename   = `cert_${certId}.pdf`;
    const filePath   = path.join(CERT_DIR, filename);

    // Generate QR code as data URL
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 120, margin: 1,
      color: { dark: '#1a0533', light: '#ffffff' }
    });

    // Generate PDF certificate
    await generateCertificatePDF({
      filePath, certId, verifyUrl, qrDataUrl,
      studentName: student.name,
      courseTitle:  course.title,
      issuedAt:     new Date(),
    });

    // Save certificate record
    cert = await Certificate.create({
      student:       student._id,
      course:        courseId,
      certificateId: certId,
      filePath,
      qrCodeUrl:     qrDataUrl,
      verifyUrl,
    });

    // Add to student's certificates
    await User.findByIdAndUpdate(student._id, { $addToSet: { certificates: cert._id },
      $addToSet: { completedCourses: courseId } });

    res.status(201).json({ certificate: cert });
  } catch (err) {
    console.error('Cert error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/certificates/download/:certId  — download the PDF
router.get('/download/:certId', protect, async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.certId })
      .populate('student course');

    if (!cert) return res.status(404).json({ error: 'Certificate not found' });

    // Only owner or admin can download
    const isOwner = cert.student._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Access denied' });

    if (!fs.existsSync(cert.filePath))
      return res.status(404).json({ error: 'Certificate file not found' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="FirstLine_Certificate_${req.params.certId}.pdf"`);
    fs.createReadStream(cert.filePath).pipe(res);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/certificates/verify/:certId  — public verification endpoint
router.get('/verify/:certId', async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.certId, isValid: true })
      .populate('student', 'name')
      .populate('course', 'title');

    if (!cert) return res.status(404).json({ valid: false, error: 'Certificate not found or invalid' });

    res.json({
      valid: true,
      certificateId: cert.certificateId,
      studentName:   cert.student.name,
      courseTitle:   cert.course.title,
      issuedAt:      cert.issuedAt,
      issuedBy:      'FirstLine Digital Academy',
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/certificates/my — student's own certs
router.get('/my', protect, async (req, res) => {
  try {
    const certs = await Certificate.find({ student: req.user._id, isValid: true })
      .populate('course', 'title slug color');
    res.json({ certificates: certs });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── PDF Generation ────────────────────────────────────────────────
async function generateCertificatePDF({ filePath, certId, studentName, courseTitle, issuedAt, qrDataUrl, verifyUrl }) {
  return new Promise((resolve, reject) => {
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
       .text(studentName, 0, 192, { align: 'center' });

    // Underline
    const nameWidth = doc.widthOfString(studentName, { fontSize: 36 });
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
       .text(courseTitle, 0, 268, { align: 'center' });

    doc.fontSize(11).fillColor('#8a7a6a')
       .font('Helvetica')
       .text('2-Week Intensive Live Training Programme', 0, 296, { align: 'center' });

    // ── Bottom section ──────────────────────────────────────────
    // Issue date
    const dateStr = issuedAt.toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' });
    doc.fontSize(10).fillColor('#b0a090')
       .text(`Issued: ${dateStr}`, 60, H-90);

    // Certificate ID
    doc.fontSize(9).fillColor('#6a5a4a')
       .text(`Certificate ID: ${certId}`, 60, H-75);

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
}

module.exports = router;
