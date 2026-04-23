const router = require('express').Router();
const c = require('../controllers/courseController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', c.getAllCourses);
router.get('/featured', c.getFeaturedCourses);
router.get('/admin/all', protect, adminOnly, c.getAllCoursesAdmin);
router.get('/:id', c.getCourse);
router.post('/', protect, adminOnly, c.courseValidation, c.createCourse);
router.put('/:id', protect, adminOnly, c.updateCourse);
router.delete('/:id', protect, adminOnly, c.deleteCourse);

module.exports = router;
