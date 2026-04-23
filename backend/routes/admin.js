const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/adminMaintenanceController');

router.post('/clear-all-data', protect, adminOnly, c.clearAllData);

module.exports = router;
