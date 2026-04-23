const ChatMessage = require('../models/ChatMessage');
const Enrollment = require('../models/Enrollment');

function communityChannelFilter(channel) {
  return {
    channel,
    $or: [{ course_id: null }, { course_id: { $exists: false } }],
  };
}

/** Latest message id per community channel + per enrolled course (unread badges). */
exports.getRecentHeads = async (req, res) => {
  try {
    const heads = {};
    const community = ['general', 'help', 'announcements'];
    for (const ch of community) {
      const m = await ChatMessage.findOne(communityChannelFilter(ch)).sort({ createdAt: -1 }).lean();
      heads[ch] = m ? String(m._id) : null;
    }
    const enrollments = await Enrollment.find({ user_id: req.user._id }).select('course_id').lean();
    for (const e of enrollments) {
      if (!e.course_id) continue;
      const m = await ChatMessage.findOne({ channel: 'course', course_id: e.course_id }).sort({ createdAt: -1 }).lean();
      heads[`course:${String(e.course_id)}`] = m ? String(m._id) : null;
    }
    res.json({ heads });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { channel, course_id } = req.query;
    const filter = {};
    if (channel) filter.channel = channel;
    if (course_id) filter.course_id = course_id;
    const messages = await ChatMessage.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const msg = await ChatMessage.create({
      ...req.body,
      user_id: req.user._id,
      user_name: req.user.full_name,
    });
    res.status(201).json(msg);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    await ChatMessage.findByIdAndDelete(req.params.id);
    res.json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
