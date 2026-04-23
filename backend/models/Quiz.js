const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: { type: [String], default: [] },
  correct_option: { type: Number, default: 0 },
  explanation: { type: String, default: null },
  points: { type: Number, default: 1 },
  order_index: { type: Number, default: 0 },
});

const quizSchema = new mongoose.Schema({
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  lesson_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
  title: { type: String, required: true },
  description: { type: String, default: null },
  is_active: { type: Boolean, default: true },
  pass_percentage: { type: Number, default: 60 },
  time_limit_minutes: { type: Number, default: null },
  questions: [quizQuestionSchema],
}, { timestamps: true });

module.exports = mongoose.model('Quiz', quizSchema);
