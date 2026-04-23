const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Enrollment = require('../models/Enrollment');

function dayRange(dateStr) {
  const d = new Date(dateStr);
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const end = new Date(start.getTime() + 86400000);
  return { start, end };
}

exports.getAttendance = async (req, res) => {
  try {
    const { course_id, date } = req.query;
    const filter = {};
    if (course_id) filter.course_id = course_id;
    if (date) filter.attendance_date = { $gte: new Date(date), $lt: new Date(new Date(date).getTime() + 86400000) };
    const records = await Attendance.find(filter).populate('user_id', 'full_name email');
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAttendanceByCourseAndDate = async (req, res) => {
  try {
    const { date } = req.query;
    const filter = { course_id: req.params.courseId };
    if (date) {
      const { start, end } = dayRange(date);
      filter.attendance_date = { $gte: start, $lt: end };
    }
    const records = await Attendance.find(filter).populate('user_id', 'full_name email');
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getHistory = async (req, res) => {
  try {
    const records = await Attendance.find({ course_id: req.params.courseId })
      .sort({ attendance_date: -1 })
      .populate('user_id', 'full_name email');
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCalendar = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const agg = await Attendance.aggregate([
      { $match: { course_id: require('mongoose').Types.ObjectId.createFromHexString(courseId) } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$attendance_date' } },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 366 },
    ]);
    res.json(
      agg.map((r) => ({
        date: r._id,
        present: r.present,
        absent: r.absent,
        late: r.late,
        total: r.total,
      }))
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getStudentsForDate = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'date is required (YYYY-MM-DD)' });

    const enrollments = await Enrollment.find({ course_id: courseId }).populate('user_id', 'full_name email');
    const { start, end } = dayRange(date);
    const attendance = await Attendance.find({
      course_id: courseId,
      attendance_date: { $gte: start, $lt: end },
    });
    const statusByUser = new Map(attendance.map((a) => [String(a.user_id), a.status]));

    res.json(
      enrollments
        .filter((e) => e.user_id)
        .map((e) => ({
          user_id: e.user_id._id,
          full_name: e.user_id.full_name,
          email: e.user_id.email,
          status: statusByUser.get(String(e.user_id._id)) || null,
        }))
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markAttendance = async (req, res) => {
  try {
    const record = await Attendance.findOneAndUpdate(
      { user_id: req.body.user_id, course_id: req.body.course_id, attendance_date: req.body.attendance_date || new Date() },
      { ...req.body, marked_by: req.user._id },
      { upsert: true, new: true }
    );
    res.json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.saveBatch = async (req, res) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records)) return res.status(400).json({ error: 'records must be an array' });

    const ops = records.map((r) => ({
      updateOne: {
        filter: {
          user_id: r.user_id,
          course_id: r.course_id,
          attendance_date: r.attendance_date || new Date(),
        },
        update: { ...r, marked_by: req.user._id },
        upsert: true,
      },
    }));

    if (ops.length === 0) return res.json({ ok: true, modified: 0 });
    const result = await Attendance.bulkWrite(ops);
    res.json({ ok: true, result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteAttendance = async (req, res) => {
  try {
    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ message: 'Attendance deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.clearAll = async (req, res) => {
  try {
    const { course_id } = req.query;
    const filter = {};
    if (course_id) {
      if (!mongoose.Types.ObjectId.isValid(course_id)) {
        return res.status(400).json({ error: 'Invalid course_id' });
      }
      filter.course_id = new mongoose.Types.ObjectId(course_id);
    }
    await Attendance.deleteMany(filter);
    res.json({ message: 'Attendance cleared' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMyAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({ user_id: req.user._id }).populate('course_id', 'title');
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markSelfAttendance = async (req, res) => {
  try {
    const { course_id } = req.body;
    if (!course_id) return res.status(400).json({ error: 'course_id is required' });
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const end = new Date(start.getTime() + 86400000);
    let record = await Attendance.findOne({
      user_id: req.user._id,
      course_id,
      attendance_date: { $gte: start, $lt: end },
    });
    if (record) {
      record.status = 'present';
      record.marked_by = null;
      await record.save();
    } else {
      record = await Attendance.create({
        user_id: req.user._id,
        course_id,
        attendance_date: now,
        status: 'present',
        marked_by: null,
      });
    }
    res.json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
