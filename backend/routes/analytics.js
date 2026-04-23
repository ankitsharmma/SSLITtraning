const router = require('express').Router();
const c = require('../controllers/analyticsController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/dashboard', protect, adminOnly, c.getDashboardStats);
router.get('/student/overview', protect, c.getStudentOverview);

module.exports = router;
