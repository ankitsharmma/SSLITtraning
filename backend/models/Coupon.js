const mongoose = require('mongoose');

const couponUsageSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  used_at: { type: Date, default: Date.now },
});

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  discount_type: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
  discount_value: { type: Number, default: 0 },
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
  min_purchase: { type: Number, default: null },
  max_uses: { type: Number, default: null },
  used_count: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true },
  expires_at: { type: Date, default: null },
  usage: [couponUsageSchema],
}, { timestamps: true });

module.exports = mongoose.model('Coupon', couponSchema);
