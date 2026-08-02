const express = require('express');
const router  = express.Router();
const { Attendance } = require('../models');
const { protect } = require('../middleware/auth');

router.get('/my', protect, async (req, res) => {
  try {
    const attendance = await Attendance.find({ student: req.user._id })
      .populate('session', 'title scheduledAt week')
      .populate('course', 'title slug color')
      .sort('-createdAt');
    res.json({ attendance });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
