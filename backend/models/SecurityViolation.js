const mongoose = require('mongoose');

const securityViolationSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  user_name: { type: String, default: '' },
  user_email: { type: String, default: '' },
  violation_type: { type: String, default: '' },
  violation_reason: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('SecurityViolation', securityViolationSchema);
