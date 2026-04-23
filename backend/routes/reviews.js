const router = require('express').Router();
const c = require('../controllers/reviewController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/course/:courseId', c.getReviews);
router.post('/', protect, c.createReview);
router.put('/:id/approve', protect, adminOnly, c.approveReview);
router.delete('/:id', protect, adminOnly, c.deleteReview);
router.get('/all', protect, adminOnly, c.getAllReviews);

module.exports = router;
