const router = require('express').Router();
const c = require('../controllers/quizController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/course/:courseId', protect, c.getQuizzes);
router.get('/admin/all', protect, adminOnly, c.getAllQuizzes);
router.post('/', protect, adminOnly, c.createQuiz);
router.put('/:id', protect, adminOnly, c.updateQuiz);
router.delete('/:id', protect, adminOnly, c.deleteQuiz);
router.post('/attempt', protect, c.submitAttempt);
router.get('/attempts/my', protect, c.getMyAttempts);
router.get('/:id', protect, c.getQuizById);

module.exports = router;
