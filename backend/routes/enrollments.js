const router = require('express').Router();
const c = require('../controllers/enrollmentController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/admin/enroll', protect, adminOnly, c.adminEnrollUser);
router.delete('/admin/:id', protect, adminOnly, c.adminRemoveEnrollment);
router.post('/', protect, c.enroll);
router.get('/my', protect, c.getMyEnrollments);
router.get('/all', protect, adminOnly, c.getAllEnrollments);
router.put('/:courseId/progress', protect, c.updateProgress);
router.get('/check/:courseId', protect, c.checkEnrollment);

module.exports = router;
