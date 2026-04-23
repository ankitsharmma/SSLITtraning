const Notification = require('../models/Notification');
const User = require('../models/User');

exports.getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user_id: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSentNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ created_by: req.user._id }).sort({ createdAt: -1 }).limit(200);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, user_id: req.user._id }, { is_read: true });
    res.json({ message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ user_id: req.user._id, is_read: false }, { is_read: true });
    res.json({ message: 'All marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createNotification = async (req, res) => {
  try {
    const { user_id, title, message, type, link, target = 'user' } = req.body;
    if (!title || !message) return res.status(400).json({ error: 'title and message are required' });

    const common = {
      title,
      message,
      type: type || 'info',
      link: link || null,
      created_by: req.user._id,
      target,
    };

    if (target === 'all') {
      const users = await User.find().select('_id');
      const docs = users.map((u) => ({ ...common, user_id: u._id }));
      const created = await Notification.insertMany(docs);
      return res.status(201).json({ count: created.length });
    }

    if (!user_id) return res.status(400).json({ error: 'user_id is required when target is not "all"' });
    const notification = await Notification.create({ ...common, user_id });
    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    const n = await Notification.findById(req.params.id);
    if (!n) return res.status(404).json({ error: 'Notification not found' });

    const isOwner = String(n.user_id) === String(req.user._id);
    const isSenderAdmin = req.user.role === 'admin' && n.created_by && String(n.created_by) === String(req.user._id);
    if (!isOwner && !isSenderAdmin) return res.status(403).json({ error: 'Access denied' });

    await Notification.findByIdAndDelete(req.params.id);
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteAllMy = async (req, res) => {
  try {
    await Notification.deleteMany({ user_id: req.user._id });
    res.json({ message: 'All notifications deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteBatch = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'ids must be a non-empty array' });
    const result = await Notification.deleteMany({ _id: { $in: ids }, created_by: req.user._id });
    res.json({ message: 'Batch deleted', deleted: result.deletedCount || 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
