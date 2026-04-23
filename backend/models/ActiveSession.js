const mongoose = require('mongoose');

const activeSessionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  session_token: { type: String, required: true },
  device_fingerprint: { type: String, required: true },
  ip_address: { type: String, default: null },
  is_valid: { type: Boolean, default: true },
  started_at: { type: Date, default: Date.now },
  last_activity: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ActiveSession', activeSessionSchema);
