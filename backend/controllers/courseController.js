const Course = require('../models/Course');
const { body } = require('express-validator');
const validate = require('../middleware/validate');

exports.courseValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('slug').trim().notEmpty().withMessage('Slug is required'),
  validate,
];

// Get all courses (public, only published)
exports.getAllCourses = async (req, res) => {
  try {
    const { category, level, search, sort, limit, exclude } = req.query;
    const filter = { published: true };
    if (category && category !== 'all') filter.category = category;
    if (level && level !== 'all') filter.level = level;
    if (search) filter.title = { $regex: search, $options: 'i' };
    if (exclude) filter._id = { $ne: exclude };

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    if (sort === 'rating') sortObj = { rating: -1 };
    if (sort === 'popular') sortObj = { students: -1 };

    let q = Course.find(filter).sort(sortObj);
    const lim = Number(limit);
    if (Number.isFinite(lim) && lim > 0) q = q.limit(Math.min(lim, 100));
    const courses = await q;
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all courses (admin - includes unpublished)
exports.getAllCoursesAdmin = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get course by slug or ID
exports.getCourse = async (req, res) => {
  try {
    const { id } = req.params;
    let course = await Course.findById(id).catch(() => null);
    if (!course) course = await Course.findOne({ slug: id });
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create course (admin)
exports.createCourse = async (req, res) => {
  try {
    const course = await Course.create(req.body);
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update course (admin)
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete course (admin)
exports.deleteCourse = async (req, res) => {
  try {
    await Course.findByIdAndDelete(req.params.id);
    res.json({ message: 'Course deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get featured courses
exports.getFeaturedCourses = async (req, res) => {
  try {
    const courses = await Course.find({ featured: true, published: true }).limit(6);
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
