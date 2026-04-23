const mongoose = require('mongoose');

const userDeviceSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fingerprint: { type: String, required: true },
  device_name: { type: String, default: null },
  browser: { type: String, default: null },
  os: { type: String, default: null },
  is_active: { type: Boolean, default: true },
  last_seen_at: { type: Date, default: Date.now },
  registered_at: { type: Date, default: Date.now },
});

userDeviceSchema.index({ user_id: 1, fingerprint: 1 }, { unique: true });

module.exports = mongoose.model('UserDevice', userDeviceSchema);
