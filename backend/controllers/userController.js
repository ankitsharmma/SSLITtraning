const mongoose = require('mongoose');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');

const MIN_NEW_PASSWORD_LEN = 8;
const Attendance = require('../models/Attendance');
const LessonCompletion = require('../models/LessonCompletion');
const ActiveSession = require('../models/ActiveSession');
const Notification = require('../models/Notification');

function parsePasswordExpiryInput(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  const s = String(raw).trim();
  if (!s) return null;
  // ISO / HTML date: YYYY-MM-DD (UTC end of calendar day)
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, day] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, day, 23, 59, 59, 999));
  }
  // Day-first: DD-MM-YYYY or DD/MM/YYYY (common in India; avoids JS parsing bugs on "12-04-2026")
  const dmy = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s);
  if (dmy) {
    const a = parseInt(dmy[1], 10);
    const b = parseInt(dmy[2], 10);
    const y = parseInt(dmy[3], 10);
    let day;
    let month;
    if (a > 12) {
      day = a;
      month = b;
    } else if (b > 12) {
      day = b;
      month = a;
    } else {
      day = a;
      month = b;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && y >= 1970 && y <= 2100) {
      return new Date(Date.UTC(y, month - 1, day, 23, 59, 59, 999));
    }
    return undefined;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return undefined;
  return d;
}

function sanitizeUserOut(userDoc) {
  const o = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete o.password;
  return o;
}

// Create user (admin) — manual accounts for dashboard onboarding
exports.createUserAdmin = async (req, res) => {
  try {
    const { full_name, email, password, role = 'student', password_expires_at } = req.body;
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password are required' });
    }
    if (String(password).length < MIN_NEW_PASSWORD_LEN) {
      return res.status(400).json({ error: `Password must be at least ${MIN_NEW_PASSWORD_LEN} characters` });
    }
    if (!['admin', 'student'].includes(role)) {
      return res.status(400).json({ error: 'role must be admin or student' });
    }
    const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (exists) return res.status(400).json({ error: 'Email already registered' });

    let pwdExp = null;
    if (password_expires_at !== undefined) {
      const parsed = parsePasswordExpiryInput(password_expires_at);
      if (parsed === undefined) return res.status(400).json({ error: 'Invalid password_expires_at' });
      pwdExp = parsed;
    }

    const user = await User.create({
      full_name: String(full_name).trim(),
      email: String(email).toLowerCase().trim(),
      password,
      password_plain_admin: password,
      role,
      password_expires_at: role === 'student' ? pwdExp : null,
    });
    const u = await User.findById(user._id).select('-password +password_plain_admin');
    res.status(201).json(sanitizeUserOut(u));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all users (admin) — optional ?role=student|admin — includes enrollment_count
// Use aggregation so `password_plain_admin` is always returned when present (Mongoose select +field can omit it in toObject() in some setups).
exports.getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const match = {};
    if (role && ['student', 'admin'].includes(String(role))) match.role = role;
    const users = await User.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $project: { password: 0 } },
    ]);
    const userIds = users.map((u) => u._id);
    let countMap = new Map();
    if (userIds.length) {
      const agg = await Enrollment.aggregate([
        { $match: { user_id: { $in: userIds } } },
        { $group: { _id: '$user_id', count: { $sum: 1 } } },
      ]);
      countMap = new Map(agg.map((a) => [String(a._id), a.count]));
    }
    const out = users.map((u) => {
      const o = { ...u };
      delete o.password;
      if (o._id != null && typeof o._id === 'object' && typeof o._id.toString === 'function') {
        o._id = o._id.toString();
      }
      o.enrollment_count = countMap.get(String(u._id)) || 0;
      return o;
    });
    res.json(out);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get one user (admin)
exports.getUserById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const rows = await User.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(id) } },
      { $project: { password: 0 } },
      { $limit: 1 },
    ]);
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    const o = { ...rows[0] };
    delete o.password;
    res.json(o);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/** Admin: reset another user's password and/or login password expiry (students). */
exports.setUserLoginCredentials = async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    const { password, password_expires_at } = req.body;
    const pwdRaw = password !== undefined && password !== null ? String(password).trim() : '';
    const hasPassword = pwdRaw.length > 0;
    const hasExpiryUpdate = password_expires_at !== undefined;

    if (!hasPassword && !hasExpiryUpdate) {
      return res.status(400).json({
        error: 'Send a new password and/or password_expires_at (YYYY-MM-DD, ISO date, or null to clear student expiry).',
      });
    }

    if (hasPassword && pwdRaw.length < MIN_NEW_PASSWORD_LEN) {
      return res.status(400).json({ error: `Password must be at least ${MIN_NEW_PASSWORD_LEN} characters` });
    }

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (hasPassword) {
      user.password = pwdRaw;
      user.password_plain_admin = pwdRaw;
      user.failed_login_attempts = 0;
      if (user.role === 'student' && !hasExpiryUpdate && user.password_expires_at) {
        const exp = new Date(user.password_expires_at);
        if (exp <= new Date()) {
          user.password_expires_at = null;
          user.markModified('password_expires_at');
        }
      }
    }

    if (hasExpiryUpdate) {
      if (user.role === 'admin') {
        return res.status(400).json({ error: 'Login password expiry applies to students only.' });
      }
      const parsed = parsePasswordExpiryInput(password_expires_at);
      if (parsed === undefined) return res.status(400).json({ error: 'Invalid password_expires_at' });
      user.password_expires_at = parsed;
      user.markModified('password_expires_at');
    }

    await user.save();
    const u = await User.findById(user._id).select('-password +password_plain_admin');
    res.json(sanitizeUserOut(u));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Unblock user (admin) — explicit; does not toggle
exports.unblockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.is_blocked = false;
    user.blocked_at = null;
    user.block_reason = null;
    user.failed_login_attempts = 0;
    await user.save();
    res.json({ message: 'User unblocked', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Block/Unblock user (admin) — toggle
exports.toggleBlock = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.is_blocked = !user.is_blocked;
    user.blocked_at = user.is_blocked ? new Date() : null;
    user.block_reason = user.is_blocked
      ? (req.body.block_reason || req.body.reason || 'Blocked by admin')
      : null;
    if (!user.is_blocked) user.failed_login_attempts = 0;
    await user.save();

    res.json({ message: user.is_blocked ? 'User blocked' : 'User unblocked', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete user (admin)
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    await Promise.all([
      Enrollment.deleteMany({ user_id: user._id }),
      Attendance.deleteMany({ user_id: user._id }),
      LessonCompletion.deleteMany({ user_id: user._id }),
      ActiveSession.deleteMany({ user_id: user._id }),
      Notification.deleteMany({ user_id: user._id }),
    ]);
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Set student panel access end date (admin) — null clears limit
exports.setAccessExpiry = async (req, res) => {
  try {
    let { access_expires_at } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Panel expiry applies to students only.' });
    }
    if (access_expires_at === null || access_expires_at === '' || access_expires_at === undefined) {
      user.access_expires_at = null;
    } else {
      const s = String(access_expires_at).trim();
      let d;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const [y, m, day] = s.split('-').map(Number);
        d = new Date(Date.UTC(y, m - 1, day, 23, 59, 59, 999));
      } else {
        d = new Date(s);
      }
      if (Number.isNaN(d.getTime())) return res.status(400).json({ error: 'Invalid date' });
      user.access_expires_at = d;
    }
    await user.save();
    const o = user.toObject();
    delete o.password;
    res.json(o);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: edit user profile fields (any user)
exports.updateUserProfileAdmin = async (req, res) => {
  try {
    const { full_name, email, phone, notification_sound_enabled, avatar_url } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (full_name !== undefined) user.full_name = String(full_name).trim();
    if (phone !== undefined) user.phone = phone === '' || phone === null ? null : String(phone).trim();
    if (notification_sound_enabled !== undefined) {
      user.notification_sound_enabled = Boolean(notification_sound_enabled);
    }
    if (avatar_url !== undefined) user.avatar_url = avatar_url === '' || avatar_url === null ? null : String(avatar_url).trim();
    if (email !== undefined) {
      const e = String(email).toLowerCase().trim();
      const taken = await User.findOne({ email: e, _id: { $ne: user._id } });
      if (taken) return res.status(400).json({ error: 'Email already registered' });
      user.email = e;
    }
    await user.save();
    const o = user.toObject();
    delete o.password;
    res.json(o);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: clear student browser lock so they can sign in from a new profile once
exports.clearBrowserDevice = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Admins are not browser-locked.' });
    }
    user.browser_device_id = null;
    user.failed_login_attempts = 0;
    await user.save();
    const o = user.toObject();
    delete o.password;
    res.json({
      message: 'Browser lock cleared. The student can sign in once from a new browser to bind it again.',
      user: o,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Change user role (admin)
exports.changeRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['admin', 'student'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
