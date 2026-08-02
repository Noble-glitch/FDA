// students.js
const express = require('express');
const router  = express.Router();
const { User, Progress, Attendance, Course } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');

// GET student dashboard data
router.get('/dashboard', protect, async (req, res) => {
  try {
    const studentId = req.user._id;
    const courseIds = req.user.enrolledCourses.map(c => c._id || c);

    const [progresses, recentAttendance, courses] = await Promise.all([
      Progress.find({ student: studentId }).populate('course', 'title slug color icon instructor'),
      Attendance.find({ student: studentId })
        .populate('session', 'title scheduledAt')
        .populate('course', 'title slug')
        .sort('-createdAt').limit(10),
      Course.find({ _id: { $in: courseIds } }, 'title instructor'),
    ]);

    // Get unique instructors from enrolled courses
    const instructors = [...new Set(courses.map(c => c.instructor))].filter(Boolean);

    res.json({ progresses, recentAttendance, instructors });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET student attendance for a course
router.get('/attendance/:courseId', protect, async (req, res) => {
  try {
    const attendance = await Attendance.find({
      student: req.user._id,
      course: req.params.courseId
    }).populate('session', 'title scheduledAt week sessionNumber').sort('createdAt');
    res.json({ attendance });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;

// ══════════════════════════════════════════════
// attendance.js — separate file for admin attendance management
// ══════════════════════════════════════════════
// This is included inline here for brevity; split as needed

// admin.js
