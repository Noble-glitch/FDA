const express = require('express');
const router = express.Router();
const { Testimonial } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const testimonials = await Testimonial.find({ status: 'approved' })
      .populate('student', 'name')
      .populate('course', 'title slug')
      .sort('-createdAt')
      .limit(10);
    res.json({ testimonials });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/mine', protect, async (req, res) => {
  try {
    const testimonial = await Testimonial.findOne({ student: req.user._id })
      .sort('-createdAt')
      .populate('course', 'title slug');
    res.json({ testimonial });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/pending', protect, adminOnly, async (req, res) => {
  try {
    const testimonials = await Testimonial.find()
      .populate('student', 'name email')
      .populate('course', 'title slug')
      .sort('status -createdAt');
    res.json({ testimonials });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Only students can submit testimonials' });
    }
    const { message, rating, course } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const testimonial = await Testimonial.create({
      student: req.user._id,
      name: req.user.name,
      course,
      message,
      rating,
    });

    res.status(201).json({ testimonial });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const testimonial = await Testimonial.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('student', 'name email')
      .populate('course', 'title slug');
    if (!testimonial) {
      return res.status(404).json({ error: 'Testimonial not found' });
    }
    res.json({ testimonial });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
