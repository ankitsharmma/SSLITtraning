const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  user_name: { type: String, default: '' },
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
  channel: { type: String, default: 'general' },
  message: { type: String, required: true },
}, { timestamps: true });

/** Auto-delete each message 24 hours after it was created (MongoDB TTL). */
chatMessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
