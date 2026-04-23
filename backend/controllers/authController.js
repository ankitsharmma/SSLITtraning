const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const validate = require('../middleware/validate');

const MAX_FAILED_LOGINS = 5;

function studentPasswordChangeRequired(user) {
  if (!user || user.role !== 'student') return false;
  if (!user.password_expires_at) return false;
  return new Date() > new Date(user.password_expires_at);
}

const generateToken = (id) => {
  return jwt.sign({ id: String(id) }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

exports.registerValidation = [
  body('full_name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  validate,
];

exports.loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

exports.register = async (req, res) => {
  try {
    const { full_name, email, password, device_id } = req.body;
    const d = device_id ? String(device_id).trim() : '';
    if (d && d.length < 8) {
      return res.status(400).json({ error: 'If device_id is provided it must be at least 8 characters.' });
    }
    const userExists = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (userExists) return res.status(400).json({ error: 'User already exists with this email' });

    const user = await User.create({
      full_name,
      email,
      password,
      password_plain_admin: password,
      browser_device_id: d.length >= 8 ? d : null,
      failed_login_attempts: 0,
    });
    const token = generateToken(user._id);

    res.status(201).json({
      token,
      password_change_required: studentPasswordChangeRequired(user),
      user: {
        id: user._id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        avatar_url: user.avatar_url,
        phone: user.phone,
        notification_sound_enabled: user.notification_sound_enabled !== false,
        access_expires_at: user.access_expires_at,
        password_expires_at: user.password_expires_at,
        password_change_required: studentPasswordChangeRequired(user),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, device_id } = req.body;
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      user.failed_login_attempts = (user.failed_login_attempts || 0) + 1;
      if (user.role !== 'admin' && user.failed_login_attempts >= MAX_FAILED_LOGINS) {
        user.is_blocked = true;
        user.blocked_at = new Date();
        user.block_reason =
          user.block_reason ||
          'Automatic block: too many failed login attempts. Ask an administrator to unblock you with a reason.';
        await user.save();
        return res.status(403).json({
          error: 'Too many failed login attempts. Your account has been blocked.',
          block_reason: user.block_reason,
        });
      }
      await user.save();
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    user.failed_login_attempts = 0;
    await user.save();

    if (user.is_blocked) {
      return res.status(403).json({
        error: 'Your account has been blocked.',
        block_reason: user.block_reason || 'Please contact support if you believe this is a mistake.',
      });
    }
    if (user.role === 'student' && user.access_expires_at && new Date() > new Date(user.access_expires_at)) {
      return res.status(403).json({
        error: 'Your dashboard access period has ended. Contact the administrator to extend access.',
        access_expired: true,
      });
    }

    if (user.role === 'student') {
      const d = device_id ? String(device_id).trim() : '';
      if (user.browser_device_id) {
        if (!d || d !== user.browser_device_id) {
          return res.status(403).json({
            error:
              'This account is tied to a different browser profile. Sign in using the same Chrome/browser profile where you registered, or ask an admin to reset browser lock.',
            device_mismatch: true,
          });
        }
      } else if (d) {
        user.browser_device_id = d;
        await user.save();
      }
    }

    const token = generateToken(user._id);
    res.json({
      token,
      password_change_required: studentPasswordChangeRequired(user),
      user: {
        id: user._id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        avatar_url: user.avatar_url,
        phone: user.phone,
        notification_sound_enabled: user.notification_sound_enabled !== false,
        is_blocked: user.is_blocked,
        block_reason: user.block_reason,
        access_expires_at: user.access_expires_at,
        password_expires_at: user.password_expires_at,
        password_change_required: studentPasswordChangeRequired(user),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMe = async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      full_name: req.user.full_name,
      email: req.user.email,
      role: req.user.role,
      avatar_url: req.user.avatar_url,
      phone: req.user.phone,
      notification_sound_enabled: req.user.notification_sound_enabled !== false,
      is_blocked: req.user.is_blocked,
      block_reason: req.user.block_reason,
      access_expires_at: req.user.access_expires_at,
      password_expires_at: req.user.password_expires_at,
      password_change_required: studentPasswordChangeRequired(req.user),
    },
  });
};

exports.updateProfile = async (req, res) => {
  try {
    const { full_name, phone, notification_sound_enabled, avatar_url, email, current_password } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const newEmail = email !== undefined ? String(email).toLowerCase().trim() : null;
    if (newEmail && newEmail !== String(user.email).toLowerCase()) {
      if (!current_password) {
        return res.status(400).json({ error: 'Current password is required to change email' });
      }
      const ok = await user.matchPassword(current_password);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });
      const taken = await User.findOne({ email: newEmail, _id: { $ne: user._id } });
      if (taken) return res.status(400).json({ error: 'Email already registered' });
      user.email = newEmail;
    }

    if (full_name !== undefined) user.full_name = String(full_name).trim();
    if (phone !== undefined) user.phone = phone === '' ? null : String(phone).trim();
    if (notification_sound_enabled !== undefined) {
      user.notification_sound_enabled = Boolean(notification_sound_enabled);
    }
    if (avatar_url !== undefined) user.avatar_url = avatar_url === '' ? null : String(avatar_url).trim();

    await user.save();
    const o = user.toObject();
    delete o.password;
    res.json({ user: o });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error:
          'Only administrators can change passwords. If your login password expired, ask an administrator to reset it.',
      });
    }
    const current_password = req.body.current_password || req.body.currentPassword;
    const new_password = req.body.new_password || req.body.newPassword;
    if (!new_password || String(new_password).length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }
    const user = await User.findById(req.user._id);
    const isMatch = await user.matchPassword(current_password);
    if (!isMatch) return res.status(400).json({ error: 'Current password is incorrect' });

    user.password = new_password;
    user.password_plain_admin = new_password;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

