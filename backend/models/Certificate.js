const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  cert_id: { type: String, required: true, unique: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  student_name: { type: String, default: '' },
  course_title: { type: String, default: '' },
  instructor: { type: String, default: null },
  category: { type: String, default: null },
  issued_at: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Certificate', certificateSchema);
