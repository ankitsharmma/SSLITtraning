const fs = require('fs').promises;
const path = require('path');

const QuizAttempt = require('../models/QuizAttempt');
const LessonCompletion = require('../models/LessonCompletion');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const Discussion = require('../models/Discussion');
const ChatMessage = require('../models/ChatMessage');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const Certificate = require('../models/Certificate');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const Quiz = require('../models/Quiz');
const LiveSession = require('../models/LiveSession');
const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const ContactMessage = require('../models/ContactMessage');
const SecurityViolation = require('../models/SecurityViolation');
const ActiveSession = require('../models/ActiveSession');
const UserDevice = require('../models/UserDevice');
const User = require('../models/User');
const CmsOffer = require('../models/CmsOffer');
const CmsTeamMember = require('../models/CmsTeamMember');
const CmsService = require('../models/CmsService');
const CmsTestimonial = require('../models/CmsTestimonial');

const REQUIRED_PHRASE = 'DELETE ALL DATA';

async function unlinkTree(dir) {
  let files = 0;
  async function walk(d) {
    let entries;
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else {
        try {
          await fs.unlink(p);
          files += 1;
        } catch {
          /* ignore */
        }
      }
    }
  }
  await walk(dir);
  return files;
}

/**
 * POST /api/admin/clear-all-data
 * Admin only. Deletes operational data; keeps User.role === 'admin' and SiteSettings.
 * Production: set DANGER_ZONE_CLEAR_ENABLED=true in backend .env or this returns 403.
 */
exports.clearAllData = async (req, res) => {
  try {
    if (String(req.body?.confirmPhrase || '') !== REQUIRED_PHRASE) {
      return res.status(400).json({
        error: `Confirmation phrase must be exactly: ${REQUIRED_PHRASE}`,
      });
    }

    if (process.env.NODE_ENV === 'production' && process.env.DANGER_ZONE_CLEAR_ENABLED !== 'true') {
      return res.status(403).json({
        error:
          'This action is disabled in production until you set DANGER_ZONE_CLEAR_ENABLED=true in backend .env (then restart the API).',
      });
    }

    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount === 0) {
      return res.status(400).json({ error: 'No admin user exists. Aborted to prevent total lockout.' });
    }

    const summary = {};

    const del = async (label, fn) => {
      const r = await fn();
      summary[label] = r.deletedCount ?? r ?? 0;
    };

    await del('quizAttempts', () => QuizAttempt.deleteMany({}));
    await del('lessonCompletions', () => LessonCompletion.deleteMany({}));
    await del('enrollments', () => Enrollment.deleteMany({}));
    await del('attendance', () => Attendance.deleteMany({}));
    await del('discussions', () => Discussion.deleteMany({}));
    await del('chatMessages', () => ChatMessage.deleteMany({}));
    await del('notifications', () => Notification.deleteMany({}));
    await del('reviews', () => Review.deleteMany({}));
    await del('certificates', () => Certificate.deleteMany({}));
    await del('payments', () => Payment.deleteMany({}));
    await del('coupons', () => Coupon.deleteMany({}));
    await del('quizzes', () => Quiz.deleteMany({}));
    await del('liveSessions', () => LiveSession.deleteMany({}));
    await del('lessons', () => Lesson.deleteMany({}));
    await del('courses', () => Course.deleteMany({}));
    await del('contactMessages', () => ContactMessage.deleteMany({}));
    await del('securityViolations', () => SecurityViolation.deleteMany({}));
    await del('activeSessions', () => ActiveSession.deleteMany({}));
    await del('userDevices', () => UserDevice.deleteMany({}));

    const userResult = await User.deleteMany({ role: { $ne: 'admin' } });
    summary.nonAdminUsers = userResult.deletedCount;

    await del('cmsOffers', () => CmsOffer.deleteMany({}));
    await del('cmsTeamMembers', () => CmsTeamMember.deleteMany({}));
    await del('cmsServices', () => CmsService.deleteMany({}));
    await del('cmsTestimonials', () => CmsTestimonial.deleteMany({}));

    const uploadsRoot = path.join(__dirname, '..', 'uploads');
    let uploadFiles = 0;
    for (const sub of ['videos', 'pdfs', 'images']) {
      uploadFiles += await unlinkTree(path.join(uploadsRoot, sub));
    }
    summary.uploadFilesRemoved = uploadFiles;

    return res.json({
      ok: true,
      message:
        'Operational data cleared. Admin accounts and Site Settings document were preserved. Reload the admin panel.',
      summary,
    });
  } catch (err) {
    console.error('clearAllData:', err);
    return res.status(500).json({ error: err.message || 'Clear failed' });
  }
};
