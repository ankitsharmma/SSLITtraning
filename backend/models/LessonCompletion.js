const mongoose = require('mongoose');

const lessonCompletionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  lesson_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
  completed_at: { type: Date, default: Date.now },
});

lessonCompletionSchema.index({ user_id: 1, lesson_id: 1 }, { unique: true });

module.exports = mongoose.model('LessonCompletion', lessonCompletionSchema);
