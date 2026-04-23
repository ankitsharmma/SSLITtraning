const router = require('express').Router();
const c = require('../controllers/attendanceController');
const { protect, adminOnly } = require('../middleware/auth');

// Admin views / management
router.get('/', protect, adminOnly, c.getAttendance);
router.get('/course/:courseId', protect, adminOnly, c.getAttendanceByCourseAndDate);
router.get('/history/:courseId', protect, adminOnly, c.getHistory);
router.get('/calendar/:courseId', protect, adminOnly, c.getCalendar);
router.get('/students/:courseId', protect, adminOnly, c.getStudentsForDate);
router.post('/', protect, adminOnly, c.markAttendance);
router.post('/batch', protect, adminOnly, c.saveBatch);
router.delete('/clear', protect, adminOnly, c.clearAll);
router.delete('/:id', protect, adminOnly, c.deleteAttendance);

// Student endpoints
router.get('/my', protect, c.getMyAttendance);
router.post('/self', protect, c.markSelfAttendance);

module.exports = router;
