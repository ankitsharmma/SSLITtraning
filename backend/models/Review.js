const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  review: { type: String, default: null },
  is_approved: { type: Boolean, default: false },
}, { timestamps: true });

reviewSchema.index({ user_id: 1, course_id: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
