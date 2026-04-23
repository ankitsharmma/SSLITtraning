const jwt = require('jsonwebtoken');
const User = require('../models/User');

function passwordChangeRequired(user) {
  if (!user || user.role !== 'student') return false;
  if (!user.password_expires_at) return false;
  return new Date() > new Date(user.password_expires_at);
}

function allowWhenPasswordExpired(req) {
  const p = req.path || '';
  const url = req.originalUrl || '';
  if (p === '/me' || url.includes('/auth/me')) return true;
  return false;
}

async function loadUserFromToken(token) {
  if (!token) return null;
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');
  return user;
}

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ error: 'Not authorized, no token' });

  try {
    req.user = await loadUserFromToken(token);
    if (!req.user) return res.status(401).json({ error: 'User not found' });
    if (req.user.is_blocked) {
      return res.status(403).json({
        error: 'Your account has been blocked.',
        block_reason: req.user.block_reason || 'Please contact support if you need help.',
      });
    }
    if (
      req.user.role === 'student' &&
      req.user.access_expires_at &&
      new Date() > new Date(req.user.access_expires_at)
    ) {
      return res.status(403).json({
        error: 'Your dashboard access period has ended. Contact the administrator to extend access.',
        access_expired: true,
      });
    }
    const deviceHdr = req.headers['x-browser-device-id'] || req.headers['X-Browser-Device-Id'];
    if (req.user.role === 'student' && req.user.browser_device_id) {
      if (!deviceHdr || String(deviceHdr) !== String(req.user.browser_device_id)) {
        return res.status(403).json({
          error:
            'This session does not match your registered browser profile. Sign in from the same Chrome/browser profile, or ask an admin to reset browser lock.',
          device_mismatch: true,
        });
      }
    }
    if (passwordChangeRequired(req.user) && !allowWhenPasswordExpired(req)) {
      return res.status(403).json({
        error:
          'Your login password has expired. Ask your administrator to set a new password for your account before you can use the dashboard.',
        password_change_required: true,
      });
    }
    next();
  } catch (error) {
    res.status(401).json({ error: 'Not authorized, token invalid' });
  }
};

/**
 * Video streaming: same as protect but token from `?token=` and device from `?did=` (no headers on <video>).
 */
const protectStream = async (req, res, next) => {
  const token =
    (req.headers.authorization && req.headers.authorization.startsWith('Bearer')
      ? req.headers.authorization.split(' ')[1]
      : null) || (req.query.token ? String(req.query.token) : null);
  if (!token) return res.status(401).json({ error: 'Not authorized, no token' });

  try {
    req.user = await loadUserFromToken(token);
    if (!req.user) return res.status(401).json({ error: 'User not found' });
    if (req.user.is_blocked) {
      return res.status(403).json({ error: 'Your account has been blocked.' });
    }
    if (
      req.user.role === 'student' &&
      req.user.access_expires_at &&
      new Date() > new Date(req.user.access_expires_at)
    ) {
      return res.status(403).json({ error: 'Dashboard access ended.', access_expired: true });
    }
    const deviceHdr = req.headers['x-browser-device-id'] || req.headers['X-Browser-Device-Id'];
    const deviceQ = req.query.did ? String(req.query.did) : '';
    const device = deviceHdr || deviceQ;
    if (req.user.role === 'student' && req.user.browser_device_id) {
      if (!device || String(device) !== String(req.user.browser_device_id)) {
        return res.status(403).json({ error: 'Device mismatch', device_mismatch: true });
      }
    }
    if (passwordChangeRequired(req.user)) {
      return res.status(403).json({ error: 'Password expired', password_change_required: true });
    }
    next();
  } catch (error) {
    res.status(401).json({ error: 'Not authorized, token invalid' });
  }
};

// Admin only middleware
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Access denied. Admin only.' });
  }
};

/** Sets req.user when Bearer token is valid; never 403/401 (for public routes that hide some fields). */
const optionalAttachUser = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return next();
  try {
    req.user = await loadUserFromToken(token);
  } catch {
    req.user = null;
  }
  next();
};

module.exports = { protect, adminOnly, protectStream, passwordChangeRequired, optionalAttachUser };
