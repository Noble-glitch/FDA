const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const { Recording, Session, Progress } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');

// ── Multer config ─────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../uploads/recordings');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname);
    const name = `rec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['video/mp4','video/webm','video/ogg','video/quicktime'];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error('Only video files allowed'));
  }
});

// GET recordings for a course — authenticated + enrolled only
router.get('/course/:courseId', protect, async (req, res) => {
  try {
    const { courseId } = req.params;
    const isAdmin  = req.user.role === 'admin';
    const enrolled = req.user.enrolledCourses.map(c => c.toString());
    if (!isAdmin && !enrolled.includes(courseId))
      return res.status(403).json({ error: 'Not enrolled in this course' });

    const recordings = await Recording.find({ course: courseId, isActive: true })
      .populate('session', 'title scheduledAt week')
      .sort('-createdAt');
    res.json({ recordings });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── SECURE VIDEO STREAMING ────────────────────────────────────────
// GET /api/recordings/stream/:id
// No direct URL — must pass auth token via header
router.get('/stream/:id', protect, async (req, res) => {
  try {
    const recording = await Recording.findById(req.params.id).populate('course');
    if (!recording || !recording.isActive)
      return res.status(404).json({ error: 'Recording not found' });

    // Check enrollment
    const isAdmin  = req.user.role === 'admin';
    const enrolled = req.user.enrolledCourses.map(c => c.toString());
    if (!isAdmin && !enrolled.includes(recording.course._id.toString()))
      return res.status(403).json({ error: 'Access denied — not enrolled' });

    const filePath = recording.filePath;
    if (!fs.existsSync(filePath))
      return res.status(404).json({ error: 'Video file not found on server' });

    const stat    = fs.statSync(filePath);
    const total   = stat.size;
    const range   = req.headers.range;

    // Track viewing progress
    await Progress.findOneAndUpdate(
      { student: req.user._id, course: recording.course._id },
      { $addToSet: { recordingsWatched: recording._id } },
      { new: true }
    );

    if (range) {
      // Partial content (streaming)
      const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
      const start  = parseInt(startStr, 10);
      const end    = endStr ? parseInt(endStr, 10) : Math.min(start + 1024 * 1024, total - 1);
      const chunkSize = end - start + 1;
      const file   = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range':  `bytes ${start}-${end}/${total}`,
        'Accept-Ranges':  'bytes',
        'Content-Length': chunkSize,
        'Content-Type':   recording.mimeType || 'video/mp4',
        // Anti-download headers
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      });
      file.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length':    total,
        'Content-Type':      recording.mimeType || 'video/mp4',
        'Content-Disposition': 'inline',
        'Accept-Ranges':     'bytes',
        'Cache-Control':     'no-store',
      });
      fs.createReadStream(filePath).pipe(res);
    }
  } catch (err) {
    console.error('Stream error:', err);
    res.status(500).json({ error: 'Streaming failed' });
  }
});

// POST upload recording (admin)
router.post('/', protect, adminOnly, upload.single('video'), async (req, res) => {
  try {
    const { sessionId, title, duration } = req.body;
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const recording = await Recording.create({
      session:    session._id,
      course:     session.course,
      title,
      duration,
      filename:   req.file.filename,
      filePath:   req.file.path,
      fileSize:   req.file.size,
      mimeType:   req.file.mimetype,
      uploadedBy: req.user._id,
    });

    // Link recording back to session
    session.recording = recording._id;
    await session.save();

    res.status(201).json({ recording });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE recording
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const recording = await Recording.findById(req.params.id);
    if (!recording) return res.status(404).json({ error: 'Not found' });

    // Delete file from disk
    if (fs.existsSync(recording.filePath)) fs.unlinkSync(recording.filePath);
    recording.isActive = false;
    await recording.save();
    res.json({ message: 'Recording removed' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
