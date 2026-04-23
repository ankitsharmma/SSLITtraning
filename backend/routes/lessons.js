const router = require('express').Router();
const c = require('../controllers/lessonController');
const { protect, adminOnly, protectStream } = require('../middleware/auth');

router.head('/stream/:lessonId', protectStream, c.streamLessonVideoHead);
router.get('/stream/:lessonId', protectStream, c.streamLessonVideo);
router.head('/notes/:lessonId/pdf', protectStream, c.streamLessonNotesHead);
router.get('/notes/:lessonId/pdf', protectStream, c.streamLessonNotesPdf);
router.get('/course/:courseId', c.getLessons);
router.post('/course/:courseId', protect, adminOnly, c.createLesson);
router.put('/:id', protect, adminOnly, c.updateLesson);
router.delete('/:id', protect, adminOnly, c.deleteLesson);
router.post('/complete', protect, c.completeLesson);
router.get('/completions/:courseId', protect, c.getCompletions);

module.exports = router;
