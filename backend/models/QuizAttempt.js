const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quiz_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  answers: { type: mongoose.Schema.Types.Mixed, default: null },
  score: { type: Number, default: 0 },
  total_points: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  passed: { type: Boolean, default: false },
  started_at: { type: Date, default: Date.now },
  completed_at: { type: Date, default: null },
});

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
