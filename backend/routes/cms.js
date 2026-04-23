const router = require('express').Router();
const c = require('../controllers/cmsController');
const { protect, adminOnly, optionalAttachUser } = require('../middleware/auth');

router.get('/ping', (req, res) => res.json({ ok: true, scope: 'cms' }));

router.get('/site-settings', optionalAttachUser, c.getSiteSettings);
router.put('/site-settings', protect, adminOnly, c.updateSiteSettings);

router.get('/content-admin', protect, adminOnly, c.getAdminContentBundle);

// Admin/manage routes first so paths like /services/manage never match /services/:id
router.get('/manage/services', protect, adminOnly, c.listServicesAll);
router.post('/manage/services', protect, adminOnly, c.createService);
router.put('/manage/services/:id', protect, adminOnly, c.updateService);
router.delete('/manage/services/:id', protect, adminOnly, c.deleteService);

router.get('/manage/team', protect, adminOnly, c.listTeamAll);
router.post('/manage/team', protect, adminOnly, c.createTeamMember);
router.put('/manage/team/:id', protect, adminOnly, c.updateTeamMember);
router.delete('/manage/team/:id', protect, adminOnly, c.deleteTeamMember);

router.get('/manage/offers', protect, adminOnly, c.listOffersAll);
router.post('/manage/offers', protect, adminOnly, c.createOffer);
router.put('/manage/offers/:id', protect, adminOnly, c.updateOffer);
router.delete('/manage/offers/:id', protect, adminOnly, c.deleteOffer);

router.get('/manage/testimonials', protect, adminOnly, c.listTestimonialsAll);
router.post('/manage/testimonials', protect, adminOnly, c.createTestimonial);
router.put('/manage/testimonials/:id', protect, adminOnly, c.updateTestimonial);
router.delete('/manage/testimonials/:id', protect, adminOnly, c.deleteTestimonial);

router.get('/services', c.listServicesPublic);
router.get('/services/:id', c.getServicePublic);

router.get('/team', c.listTeamPublic);
router.get('/team/:id', c.getTeamPublic);

router.get('/offers', c.listOffersPublic);

router.get('/testimonials', c.listTestimonialsPublic);

module.exports = router;
