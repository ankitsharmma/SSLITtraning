const router = require('express').Router();
const c = require('../controllers/notificationController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, c.getMyNotifications);
router.get('/sent', protect, adminOnly, c.getSentNotifications);
router.put('/read-all', protect, c.markAllRead);
router.put('/:id/read', protect, c.markRead);
router.post('/', protect, adminOnly, c.createNotification);
router.delete('/all', protect, c.deleteAllMy);
router.delete('/batch', protect, adminOnly, c.deleteBatch);
router.delete('/:id', protect, c.deleteNotification);

module.exports = router;
