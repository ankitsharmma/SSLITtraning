const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: true },
  description: { type: String, default: null },
  content: { type: String, default: null },
  video_url: { type: String, default: null },
  /** Admin-uploaded PDF notes; served only via authenticated /lessons/notes/:id/pdf */
  notes_pdf_url: { type: String, default: null },
  duration: { type: String, default: null },
  order_index: { type: Number, default: 0 },
  is_free: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Lesson', lessonSchema);
