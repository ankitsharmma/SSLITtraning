const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  full_name: { type: String, default: '' },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  phone: { type: String, default: null },
  /** Browser chime when new notifications or community chat unread increase */
  notification_sound_enabled: { type: Boolean, default: true },
  avatar_url: { type: String, default: null },
  role: { type: String, enum: ['admin', 'student'], default: 'student' },
  is_blocked: { type: Boolean, default: false },
  blocked_at: { type: Date, default: null },
  block_reason: { type: String, default: null },
  /**
   * Presence tracking (best-effort):
   * - `last_active_at` updated via client heartbeat.
   * - `active_session_started_at` marks the start of the current “online” session (used to compute active-for time).
   */
  last_active_at: { type: Date, default: null },
  active_session_started_at: { type: Date, default: null },
  /** When set (students only), login and API access are denied after this instant. Admins ignore this field. */
  access_expires_at: { type: Date, default: null },
  /** After this instant the student must set a new password (or admin resets) before using the dashboard. */
  password_expires_at: { type: Date, default: null },
  /**
   * Last password known to admins (set when admin creates/resets password).
   * Not selected by default; never expose to non-admin APIs.
   */
  password_plain_admin: { type: String, default: null, select: false },
  /** Students: browser profile id; login/API only when header/body matches. Admins: unused. */
  browser_device_id: { type: String, default: null },
  failed_login_attempts: { type: Number, default: 0 },
  email_verified: { type: Boolean, default: false },
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
