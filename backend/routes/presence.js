const router = require('express').Router();
const c = require('../controllers/presenceController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/heartbeat', protect, c.heartbeat);
router.get('/online', protect, c.getOnline);
router.get('/admin/statuses', protect, adminOnly, c.getAllStatusesAdmin);
router.get('/admin/tracking', protect, adminOnly, c.getTrackingAdmin);

module.exports = router;

