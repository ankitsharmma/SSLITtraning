const router = require('express').Router();
const c = require('../controllers/certificateController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/', protect, c.issueCertificate);
router.get('/verify/:certId', c.verifyCertificate);
router.get('/my', protect, c.getMyCertificates);
router.get('/all', protect, adminOnly, c.getAllCertificates);
router.delete('/:id', protect, adminOnly, c.deleteCertificate);

module.exports = router;
