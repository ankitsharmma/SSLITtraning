const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  long_description: { type: String, default: null },
  category: { type: String, default: 'general' },
  level: { type: String, default: 'beginner' },
  price: { type: Number, default: 0 },
  original_price: { type: Number, default: null },
  image_url: { type: String, default: null },
  instructor: { type: String, default: null },
  duration: { type: String, default: null },
  lessons: { type: Number, default: 0 },
  students: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  syllabus: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);
