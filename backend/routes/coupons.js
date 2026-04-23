const router = require('express').Router();
const c = require('../controllers/couponController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, c.getAllCoupons);
router.post('/', protect, adminOnly, c.createCoupon);
router.post('/validate', protect, c.validateCoupon);
router.post('/apply', protect, c.applyCoupon);
router.put('/:id', protect, adminOnly, c.updateCoupon);
router.delete('/:id', protect, adminOnly, c.deleteCoupon);

module.exports = router;
