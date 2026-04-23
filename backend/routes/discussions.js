const router = require('express').Router();
const c = require('../controllers/discussionController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/course/:courseId', protect, c.getPosts);
router.get('/:postId/replies', protect, c.getReplies);
router.post('/', protect, c.createPost);
router.put('/:id/upvote', protect, c.upvote);
router.put('/:id/pin', protect, adminOnly, c.togglePin);
router.put('/:id/resolve', protect, c.toggleResolved);
router.delete('/:id', protect, c.deletePost);

module.exports = router;
