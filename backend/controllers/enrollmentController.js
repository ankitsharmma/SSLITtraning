const mongoose = require('mongoose');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const User = require('../models/User');

// Enroll student (after payment verification)
exports.enroll = async (req, res) => {
  try {
    const { course_id } = req.body;
    const existing = await Enrollment.findOne({ user_id: req.user._id, course_id });
    if (existing) return res.status(400).json({ error: 'Already enrolled' });

    const enrollment = await Enrollment.create({ user_id: req.user._id, course_id });
    // Increment student count
    await Course.findByIdAndUpdate(course_id, { $inc: { students: 1 } });
    res.status(201).json(enrollment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get user enrollments
exports.getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ user_id: req.user._id }).populate('course_id');
    const courseIds = enrollments
      .map((e) => e.course_id && e.course_id._id)
      .filter(Boolean);
    let countMap = new Map();
    if (courseIds.length) {
      const counts = await Lesson.aggregate([
        { $match: { course_id: { $in: courseIds } } },
        { $group: { _id: '$course_id', count: { $sum: 1 } } },
      ]);
      countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    }
    const out = enrollments.map((e) => {
      const o = e.toObject ? e.toObject() : e;
      const cid = e.course_id && e.course_id._id ? e.course_id._id : e.course_id;
      o.lesson_count = cid ? countMap.get(String(cid)) || 0 : 0;
      return o;
    });
    res.json(out);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all enrollments (admin)
exports.getAllEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find().populate('course_id').populate('user_id', '-password');
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: enroll any student in a course (grant access)
exports.adminEnrollUser = async (req, res) => {
  try {
    const { user_id, course_id } = req.body;
    if (!user_id || !course_id) {
      return res.status(400).json({ error: 'user_id and course_id are required' });
    }
    if (!mongoose.Types.ObjectId.isValid(user_id)) {
      return res.status(400).json({ error: 'Invalid user_id' });
    }
    if (!mongoose.Types.ObjectId.isValid(course_id)) {
      return res.status(400).json({ error: 'Invalid course_id — pick a course from the dropdown' });
    }
    const courseDoc = await Course.findById(course_id);
    if (!courseDoc) return res.status(404).json({ error: 'Course not found' });

    const target = await User.findById(user_id);
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.role !== 'student') {
      return res.status(400).json({ error: 'Only student accounts can be enrolled in courses' });
    }
    const existing = await Enrollment.findOne({ user_id, course_id });
    if (existing) return res.status(400).json({ error: 'User already enrolled in this course' });

    const enrollment = await Enrollment.create({ user_id, course_id });
    await Course.findByIdAndUpdate(course_id, { $inc: { students: 1 } });
    const populated = await Enrollment.findById(enrollment._id)
      .populate('course_id')
      .populate('user_id', '-password');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: remove course access (unenroll)
exports.adminRemoveEnrollment = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

    const courseId = enrollment.course_id;
    await Enrollment.findByIdAndDelete(req.params.id);

    const course = await Course.findById(courseId);
    if (course) {
      const next = Math.max(0, (course.students || 0) - 1);
      await Course.findByIdAndUpdate(courseId, { students: next });
    }

    res.json({ message: 'Course access removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update progress
exports.updateProgress = async (req, res) => {
  try {
    const { progress } = req.body;
    const enrollment = await Enrollment.findOneAndUpdate(
      { user_id: req.user._id, course_id: req.params.courseId },
      { progress, ...(progress >= 100 ? { status: 'completed', completed_at: new Date() } : {}) },
      { new: true }
    );
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });
    res.json(enrollment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Check enrollment status
exports.checkEnrollment = async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({ user_id: req.user._id, course_id: req.params.courseId });
    res.json({ enrolled: !!enrollment, enrollment });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
