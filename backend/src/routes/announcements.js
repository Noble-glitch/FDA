// ══════════════════════════════════════════════
// announcements.js
// ══════════════════════════════════════════════
const express = require('express');
const router  = express.Router();
const { Announcement } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const query = { isActive: true, $or: [{ type: 'global' }] };
    if (req.user.enrolledCourses?.length) {
      query.$or.push({ type: 'course', course: { $in: req.user.enrolledCourses } });
    }
    const announcements = await Announcement.find(query)
      .populate('course', 'title slug')
      .populate('comments.author', 'name role')
      .sort('-pinned -createdAt').limit(20);
    res.json({ announcements });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const ann = await Announcement.create({ ...req.body, author: req.user._id });
    res.status(201).json({ announcement: ann });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:id/comments', protect, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Comment message is required' });
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    announcement.comments.push({
      author: req.user._id,
      name: req.user.name,
      role: req.user.role,
      message,
    });
    await announcement.save();
    await announcement.populate('course', 'title slug');
    await announcement.populate('comments.author', 'name role');
    res.json({ announcement });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:id/reactions', protect, async (req, res) => {
  try {
    const { type } = req.body;
    const allowed = ['likes', 'hearts', 'clap'];
    if (!allowed.includes(type)) return res.status(400).json({ error: 'Invalid reaction type' });
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    announcement.reactions[type] = (announcement.reactions[type] || 0) + 1;
    await announcement.save();
    await announcement.populate('course', 'title slug');
    await announcement.populate('comments.author', 'name role');
    res.json({ announcement });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const ann = await Announcement.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ announcement: ann });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Announcement.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
