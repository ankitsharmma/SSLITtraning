const mongoose = require('mongoose');

const liveSessionSchema = new mongoose.Schema({
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
  title: { type: String, required: true },
  description: { type: String, default: null },
  instructor_name: { type: String, default: null },
  scheduled_at: { type: Date, required: true },
  duration_minutes: { type: Number, default: null },
  session_url: { type: String, default: null },
  status: { type: String, default: 'scheduled' },
}, { timestamps: true });

module.exports = mongoose.model('LiveSession', liveSessionSchema);
