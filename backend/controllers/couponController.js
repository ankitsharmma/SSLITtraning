const Coupon = require('../models/Coupon');

exports.getAllCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json(coupon);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ message: 'Coupon deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Validate coupon without recording usage (cart preview)
exports.validateCoupon = async (req, res) => {
  try {
    const { code, course_id, total = 0 } = req.body;
    if (!code) return res.status(400).json({ error: 'code is required' });
    const coupon = await Coupon.findOne({ code: String(code).toUpperCase(), is_active: true });
    if (!coupon) return res.status(404).json({ error: 'Invalid coupon code' });

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date())
      return res.status(400).json({ error: 'Coupon expired' });

    if (coupon.max_uses && coupon.used_count >= coupon.max_uses)
      return res.status(400).json({ error: 'Coupon usage limit reached' });

    if (coupon.course_id && course_id && coupon.course_id.toString() !== String(course_id))
      return res.status(400).json({ error: 'Coupon not valid for this course' });

    if (coupon.min_purchase != null && Number(total) < coupon.min_purchase)
      return res.status(400).json({ error: `Minimum purchase of ${coupon.min_purchase} required` });

    const alreadyUsed = coupon.usage.find((u) => u.user_id.toString() === req.user._id.toString());
    if (alreadyUsed) return res.status(400).json({ error: 'You have already used this coupon' });

    res.json({
      id: coupon._id,
      _id: coupon._id,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Validate & apply coupon (checkout — records usage)
exports.applyCoupon = async (req, res) => {
  try {
    const { code, course_id, total } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), is_active: true });
    if (!coupon) return res.status(404).json({ error: 'Invalid coupon code' });

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date())
      return res.status(400).json({ error: 'Coupon expired' });

    if (coupon.max_uses && coupon.used_count >= coupon.max_uses)
      return res.status(400).json({ error: 'Coupon usage limit reached' });

    if (coupon.course_id && coupon.course_id.toString() !== course_id)
      return res.status(400).json({ error: 'Coupon not valid for this course' });

    if (coupon.min_purchase && total < coupon.min_purchase)
      return res.status(400).json({ error: `Minimum purchase of ${coupon.min_purchase} required` });

    // Check if user already used
    const alreadyUsed = coupon.usage.find(u => u.user_id.toString() === req.user._id.toString());
    if (alreadyUsed) return res.status(400).json({ error: 'You have already used this coupon' });

    let discount = 0;
    if (coupon.discount_type === 'percentage') discount = (total * coupon.discount_value) / 100;
    else discount = coupon.discount_value;

    // Record usage
    coupon.usage.push({ user_id: req.user._id });
    coupon.used_count = (coupon.used_count || 0) + 1;
    await coupon.save();

    res.json({ discount, final_total: Math.max(0, total - discount), coupon_id: coupon._id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
