const router = require('express').Router();
const c = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.post('/demo-checkout', protect, c.demoCheckout);
router.get('/my', protect, c.listMyPayments);

module.exports = router;
