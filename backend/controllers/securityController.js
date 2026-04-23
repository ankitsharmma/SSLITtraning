const SecurityViolation = require('../models/SecurityViolation');
const UserDevice = require('../models/UserDevice');
const ActiveSession = require('../models/ActiveSession');
const User = require('../models/User');

exports.reportViolation = async (req, res) => {
  try {
    const violation = await SecurityViolation.create({
      user_id: req.user._id,
      user_name: req.user.full_name,
      user_email: req.user.email,
      ...req.body,
    });
    // Auto-block user
    await User.findByIdAndUpdate(req.user._id, {
      is_blocked: true, blocked_at: new Date(), block_reason: req.body.violation_reason || 'Security violation',
    });
    res.status(201).json(violation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getViolations = async (req, res) => {
  try {
    const violations = await SecurityViolation.find().sort({ createdAt: -1 });
    res.json(violations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.registerDevice = async (req, res) => {
  try {
    const device = await UserDevice.findOneAndUpdate(
      { user_id: req.user._id, fingerprint: req.body.fingerprint },
      { ...req.body, user_id: req.user._id, last_seen_at: new Date() },
      { upsert: true, new: true }
    );
    res.json(device);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getDevices = async (req, res) => {
  try {
    const devices = await UserDevice.find({ user_id: req.user._id });
    res.json(devices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createSession = async (req, res) => {
  try {
    // Invalidate other sessions (1 device policy)
    await ActiveSession.updateMany(
      { user_id: req.user._id, is_valid: true },
      { is_valid: false }
    );
    const session = await ActiveSession.create({ ...req.body, user_id: req.user._id });
    res.status(201).json(session);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteViolation = async (req, res) => {
  try {
    await SecurityViolation.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.clearViolations = async (req, res) => {
  try {
    await SecurityViolation.deleteMany({});
    res.json({ message: 'Cleared' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getBlockedUsers = async (req, res) => {
  try {
    const users = await User.find({ is_blocked: true }).select('-password').sort({ blocked_at: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
