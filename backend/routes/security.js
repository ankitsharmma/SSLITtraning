const router = require('express').Router();
const c = require('../controllers/securityController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/violation', protect, c.reportViolation);
router.get('/violations', protect, adminOnly, c.getViolations);
router.delete('/violations/all', protect, adminOnly, c.clearViolations);
router.delete('/violations/:id', protect, adminOnly, c.deleteViolation);
router.get('/blocked-users', protect, adminOnly, c.getBlockedUsers);
router.post('/device', protect, c.registerDevice);
router.get('/devices', protect, c.getDevices);
router.post('/session', protect, c.createSession);

module.exports = router;
