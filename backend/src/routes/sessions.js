const express = require('express');
const router  = express.Router();
const { Session, Attendance, Progress, Course } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');

// GET sessions for a course (students see their enrolled courses only)
router.get('/course/:courseId', protect, async (req, res) => {
  try {
    const { courseId } = req.params;
    const isAdmin  = req.user.role === 'admin';
    const enrolled = req.user.enrolledCourses.map(c => c.toString());
    if (!isAdmin && !enrolled.includes(courseId))
      return res.status(403).json({ error: 'Not enrolled in this course' });

    const sessions = await Session.find({ course: courseId })
      .populate('recording', 'title _id')
      .sort('scheduledAt');
    res.json({ sessions });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET all sessions (admin)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const sessions = await Session.find()
      .populate('course', 'title slug color').sort('-scheduledAt');
    res.json({ sessions });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET upcoming sessions for logged-in student
router.get('/upcoming', protect, async (req, res) => {
  try {
    const courseIds = req.user.enrolledCourses.map(c => c._id || c);
    const sessions  = await Session.find({
      course: { $in: courseIds },
      scheduledAt: { $gte: new Date() },
      status: { $in: ['scheduled','live'] }
    }).populate('course', 'title slug color').sort('scheduledAt').limit(5);
    res.json({ sessions });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST create session (admin)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const session = await Session.create(req.body);

    // Update totalSessions in all enrolled students' progress
    const course = await Course.findById(req.body.course);
    if (course) {
      await Progress.updateMany({ course: req.body.course },
        { $inc: { totalSessions: 1 } });
    }
    res.status(201).json({ session });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT update session
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const session = await Session.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ session });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE session
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Session.findByIdAndDelete(req.params.id);
    res.json({ message: 'Session deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST mark attendance (admin marks for a session)
router.post('/:id/attendance', protect, adminOnly, async (req, res) => {
  try {
    const { studentIds, status = 'present' } = req.body;
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const records = await Promise.all(studentIds.map(studentId =>
      Attendance.findOneAndUpdate(
        { student: studentId, session: session._id },
        { student: studentId, session: session._id, course: session.course,
          status, markedBy: 'admin', joinedAt: new Date() },
        { upsert: true, new: true }
      )
    ));

    // Update progress for each student marked present
    for (const studentId of studentIds) {
      if (status === 'present') {
        const progress = await Progress.findOne({ student: studentId, course: session.course });
        if (progress) {
          progress.sessionsAttended = await Attendance.countDocuments({
            student: studentId, course: session.course, status: 'present'
          });
          const total = progress.totalSessions || 1;
          progress.percentComplete = Math.round((progress.sessionsAttended / total) * 100);
          if (progress.percentComplete >= 80 && !progress.isCompleted) {
            progress.isCompleted  = true;
            progress.completedAt  = new Date();
          }
          await progress.save();
        }
      }
    }

    res.json({ message: `Attendance marked for ${records.length} students`, records });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
