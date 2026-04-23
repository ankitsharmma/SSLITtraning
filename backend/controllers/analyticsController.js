const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Certificate = require('../models/Certificate');
const SecurityViolation = require('../models/SecurityViolation');
const Payment = require('../models/Payment');
const ActiveSession = require('../models/ActiveSession');
const Attendance = require('../models/Attendance');
const LessonCompletion = require('../models/LessonCompletion');

function startOfDayUtc(d) {
  const x = new Date(d);
  return new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate(), 0, 0, 0, 0));
}

function dayKeyUtc(d) {
  const x = new Date(d);
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(
    2,
    '0'
  )}`;
}

exports.getDashboardStats = async (req, res) => {
  try {
    const [totalStudents, totalCourses, activeCourses, totalEnrollments, totalCertificates, totalViolations, recentEnrollments] =
      await Promise.all([
        User.countDocuments({ role: 'student' }),
        Course.countDocuments(),
        Course.countDocuments({ published: true }),
        Enrollment.countDocuments(),
        Certificate.countDocuments(),
        SecurityViolation.countDocuments(),
        Enrollment.find()
          .sort({ enrolled_at: -1 })
          .limit(10)
          .populate('user_id', 'full_name email')
          .populate('course_id', 'title price'),
      ]);

    // Revenue calculation (payments are the source of truth; fallback to course prices if no payments yet)
    const paymentsAgg = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    let totalRevenue = Number(paymentsAgg?.[0]?.total) || 0;
    if (!totalRevenue) {
      const enrollmentsWithCourses = await Enrollment.find().populate('course_id', 'price');
      totalRevenue = enrollmentsWithCourses.reduce((sum, e) => sum + (e.course_id?.price || 0), 0);
    }

    // Active students (last 24h)
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeStudentIds = await ActiveSession.distinct('user_id', {
      is_valid: true,
      last_activity: { $gte: since24h },
    });
    const activeStudents = await User.countDocuments({ _id: { $in: activeStudentIds }, role: 'student' });

    // Monthly enrollments for chart
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyEnrollments = await Enrollment.aggregate([
      { $match: { enrolled_at: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$enrolled_at' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const allEnrollments = await Enrollment.find();
    const avgProgress =
      allEnrollments.length > 0
        ? Math.round(
            allEnrollments.reduce((s, e) => s + (e.progress || 0), 0) / allEnrollments.length
          )
        : 0;
    const completionRate =
      allEnrollments.length > 0
        ? Math.round(
            (allEnrollments.filter((e) => (e.progress || 0) >= 100).length / allEnrollments.length) *
              100
          )
        : 0;

    const coursesList = await Course.find().select('title').lean();
    const courseStats = coursesList
      .map((c) => {
        const enrolls = allEnrollments.filter((e) => String(e.course_id) === String(c._id));
        const n = enrolls.length;
        const avgProgress = n ? Math.round(enrolls.reduce((s, e) => s + (e.progress || 0), 0) / n) : 0;
        return {
          id: c._id,
          title: c.title,
          enrollments: n,
          avgProgress,
        };
      })
      .sort((a, b) => b.enrollments - a.enrollments);

    res.json({
      totalStudents,
      totalCourses,
      activeCourses,
      totalEnrollments,
      totalCertificates,
      totalViolations,
      activeStudents,
      totalRevenue,
      recentEnrollments,
      monthlyEnrollments,
      avgProgress,
      completionRate,
      courseStats,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Student analytics for dashboard (current user)
exports.getStudentOverview = async (req, res) => {
  try {
    const userId = req.user._id;
    const enrollments = await Enrollment.find({ user_id: userId })
      .populate('course_id', 'title lessons')
      .lean();

    const totalEnrollments = enrollments.length;
    const completedCourses = enrollments.filter((e) => (e.progress || 0) >= 100).length;
    const avgProgress = totalEnrollments
      ? Math.round(enrollments.reduce((s, e) => s + (e.progress || 0), 0) / totalEnrollments)
      : 0;
    const completionRate = totalEnrollments ? Math.round((completedCourses / totalEnrollments) * 100) : 0;

    // Attendance (last 7 days)
    const todayUtc = startOfDayUtc(new Date());
    const weekStart = new Date(todayUtc.getTime() - 6 * 24 * 60 * 60 * 1000);
    const attRows = await Attendance.find({
      user_id: userId,
      attendance_date: { $gte: weekStart },
    })
      .select('attendance_date status')
      .lean();
    const attTotal = attRows.length;
    const attPresent = attRows.filter((r) => r.status === 'present' || r.status === 'late').length;
    const attendanceRate7d = attTotal ? Math.round((attPresent / attTotal) * 100) : 0;

    // Weekly activity from lesson completions
    const completionRows = await LessonCompletion.find({
      user_id: userId,
      completed_at: { $gte: weekStart },
    })
      .select('completed_at')
      .lean();

    const dayCounts = new Map();
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart.getTime() + i * 24 * 60 * 60 * 1000);
      dayCounts.set(dayKeyUtc(d), 0);
    }
    for (const row of completionRows) {
      const k = dayKeyUtc(row.completed_at);
      if (dayCounts.has(k)) dayCounts.set(k, (dayCounts.get(k) || 0) + 1);
    }
    const weeklyActivity = Array.from(dayCounts.entries()).map(([date, count]) => ({ date, count }));

    res.json({
      totalEnrollments,
      completedCourses,
      avgProgress,
      completionRate,
      attendanceRate7d,
      weeklyActivity,
      courses: enrollments.map((e) => ({
        course_id: e.course_id?._id || e.course_id,
        title: e.course_id?.title || 'Course',
        progress: e.progress || 0,
        lesson_count: typeof e.course_id?.lessons === 'number' ? e.course_id.lessons : null,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
