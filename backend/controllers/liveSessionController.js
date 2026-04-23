const LiveSession = require('../models/LiveSession');
const Enrollment = require('../models/Enrollment');

exports.getSessions = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Sign in to view live sessions' });
    }

    let query = {};
    if (req.user.role !== 'admin') {
      const enrollments = await Enrollment.find({ user_id: req.user._id }).select('course_id').lean();
      const ids = enrollments.map((e) => e.course_id).filter(Boolean);
      if (!ids.length) {
        return res.json([]);
      }
      query = { course_id: { $in: ids } };
    }

    const sessions = await LiveSession.find(query).populate('course_id', 'title').sort({ scheduled_at: 1 });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createSession = async (req, res) => {
  try {
    const session = await LiveSession.create(req.body);
    res.status(201).json(session);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateSession = async (req, res) => {
  try {
    const session = await LiveSession.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteSession = async (req, res) => {
  try {
    const deleted = await LiveSession.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Session not found' });
    res.json({ message: 'Session deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
