const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: 'info' },
  link: { type: String, default: null },
  is_read: { type: Boolean, default: false },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  target: { type: String, default: 'user' },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
