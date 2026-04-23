const router = require('express').Router();
const c = require('../controllers/chatController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/recent-heads', protect, c.getRecentHeads);
router.get('/', protect, c.getMessages);
router.post('/', protect, c.sendMessage);
router.delete('/:id', protect, adminOnly, c.deleteMessage);

module.exports = router;
