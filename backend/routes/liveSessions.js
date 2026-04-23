const router = require('express').Router();
const c = require('../controllers/liveSessionController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, c.getSessions);
router.post('/', protect, adminOnly, c.createSession);
router.put('/:id', protect, adminOnly, c.updateSession);
router.delete('/:id', protect, adminOnly, c.deleteSession);

module.exports = router;
