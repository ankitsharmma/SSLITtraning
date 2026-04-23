const router = require('express').Router();
const c = require('../controllers/contactController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/', c.submitContact);
router.get('/', protect, adminOnly, c.getMessages);
router.put('/:id/read', protect, adminOnly, c.markRead);
router.delete('/:id', protect, adminOnly, c.deleteMessage);

module.exports = router;
