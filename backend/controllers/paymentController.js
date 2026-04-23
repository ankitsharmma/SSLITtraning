const mongoose = require('mongoose');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Payment = require('../models/Payment');

/**
 * Demo checkout: records a payment and enrolls (same rules as POST /enrollments).
 * Use for local/testing without Stripe keys.
 */
exports.demoCheckout = async (req, res) => {
  try {
    const { items, currency = 'USD', payment_method = 'card' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items array is required (course_id, amount)' });
    }

    const userId = req.user._id;
    const results = [];

    for (const item of items) {
      const courseId = item.course_id;
      if (!courseId) {
        return res.status(400).json({ error: 'Each item needs a valid course_id (MongoDB id)' });
      }
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ error: `Invalid course_id: ${courseId}. Use courses from your catalog.` });
      }
      const courseDoc = await Course.findById(courseId);
      if (!courseDoc) {
        return res.status(404).json({ error: `Course not found: ${courseId}` });
      }

      const existing = await Enrollment.findOne({ user_id: userId, course_id: courseId });
      if (!existing) {
        await Enrollment.create({ user_id: userId, course_id: courseId });
        await Course.findByIdAndUpdate(courseId, { $inc: { students: 1 } });
      }

      const amount = Number(item.amount) || 0;
      const reference = `demo_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

      await Payment.create({
        user_id: userId,
        course_id: courseId,
        amount,
        currency,
        provider: 'demo',
        status: 'completed',
        reference,
        payment_method,
      });

      results.push({ course_id: courseId, reference });
    }

    res.json({
      ok: true,
      payments: results,
      message: 'Demo payment completed. Courses are now in your dashboard.',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.listMyPayments = async (req, res) => {
  try {
    const list = await Payment.find({ user_id: req.user._id })
      .populate('course_id', 'title')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
