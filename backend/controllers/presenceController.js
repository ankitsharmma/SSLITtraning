const User = require('../models/User');
const PresenceTrack = require('../models/PresenceTrack');

const ONLINE_WINDOW_MS = Number(process.env.PRESENCE_ONLINE_WINDOW_MS || 90_000); // 90s

function isOnline(lastActiveAt, now = Date.now()) {
  if (!lastActiveAt) return false;
  const t = new Date(lastActiveAt).getTime();
  if (Number.isNaN(t)) return false;
  return now - t <= ONLINE_WINDOW_MS;
}

function secondsSince(d, now = Date.now()) {
  const t = d ? new Date(d).getTime() : NaN;
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((now - t) / 1000));
}

/**
 * Client heartbeat.
 * Updates user's last active timestamp and (if coming online) session start.
 */
exports.heartbeat = async (req, res) => {
  try {
    const now = new Date();
    const u = await User.findById(req.user._id).select('last_active_at active_session_started_at role').lean();
    if (!u) return res.status(404).json({ error: 'User not found' });

    const wasOnline = isOnline(u.last_active_at, now.getTime());
    const update = { last_active_at: now };
    if (!wasOnline) update.active_session_started_at = now;

    await User.updateOne({ _id: req.user._id }, { $set: update });

    // 24h rolling tracking (best-effort; never block the client)
    try {
      const ip =
        (typeof req.headers['x-forwarded-for'] === 'string' && req.headers['x-forwarded-for'].split(',')[0]?.trim()) ||
        req.ip ||
        null;
      const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;
      const lastPath = req.body && typeof req.body.path === 'string' ? req.body.path.slice(0, 300) : null;
      await PresenceTrack.updateOne(
        { user_id: req.user._id },
        {
          $set: { last_seen_at: now, last_ip: ip, user_agent: ua, ...(lastPath ? { last_path: lastPath } : {}) },
          $setOnInsert: { first_seen_at: now, heartbeat_count: 0 },
          $inc: { heartbeat_count: 1 },
        },
        { upsert: true }
      );
    } catch {
      // ignore
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Online users list (for students + admin).
 * Returns minimal public fields for currently online students (and admins too if desired).
 */
exports.getOnline = async (req, res) => {
  try {
    const nowMs = Date.now();
    const since = new Date(nowMs - ONLINE_WINDOW_MS);
    const rows = await User.find({
      last_active_at: { $gte: since },
      is_blocked: { $ne: true },
    })
      .select('full_name role last_active_at active_session_started_at avatar_url')
      .sort({ last_active_at: -1 })
      .limit(50)
      .lean();

    const online = rows.map((u) => ({
      user_id: String(u._id),
      full_name: u.full_name || 'Student',
      role: u.role || 'student',
      avatar_url: u.avatar_url || null,
      last_active_at: u.last_active_at || null,
      active_for_seconds: secondsSince(u.active_session_started_at, nowMs),
    }));

    res.json({ online, window_ms: ONLINE_WINDOW_MS });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Admin: see every student's status (online/offline + last seen + active for).
 */
exports.getAllStatusesAdmin = async (req, res) => {
  try {
    const nowMs = Date.now();
    const rows = await User.find({ role: 'student' })
      .select('full_name email avatar_url last_active_at active_session_started_at is_blocked')
      .sort({ full_name: 1 })
      .lean();

    const students = rows.map((u) => {
      const online = isOnline(u.last_active_at, nowMs);
      return {
        user_id: String(u._id),
        full_name: u.full_name || 'Student',
        email: u.email,
        avatar_url: u.avatar_url || null,
        is_blocked: Boolean(u.is_blocked),
        online,
        last_active_at: u.last_active_at || null,
        active_for_seconds: online ? secondsSince(u.active_session_started_at, nowMs) : 0,
      };
    });

    res.json({ students, window_ms: ONLINE_WINDOW_MS });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Admin: 24h rolling tracking list (auto-expires via TTL index).
 * Includes online/offline status + last seen + session duration estimate.
 */
exports.getTrackingAdmin = async (req, res) => {
  try {
    const nowMs = Date.now();
    const tracks = await PresenceTrack.find({})
      .sort({ last_seen_at: -1 })
      .limit(300)
      .lean();

    const userIds = tracks.map((t) => t.user_id).filter(Boolean);
    const users = await User.find({ _id: { $in: userIds } })
      .select('full_name email avatar_url last_active_at active_session_started_at is_blocked')
      .lean();
    const uMap = new Map(users.map((u) => [String(u._id), u]));

    const out = tracks.map((t) => {
      const u = uMap.get(String(t.user_id));
      const online = u ? isOnline(u.last_active_at, nowMs) && !u.is_blocked : false;
      return {
        user_id: String(t.user_id),
        full_name: u?.full_name || 'Student',
        email: u?.email || null,
        avatar_url: u?.avatar_url || null,
        is_blocked: Boolean(u?.is_blocked),
        online,
        last_active_at: u?.last_active_at || null,
        active_for_seconds: online ? secondsSince(u?.active_session_started_at, nowMs) : 0,
        first_seen_at: t.first_seen_at || null,
        last_seen_at: t.last_seen_at || null,
        heartbeat_count: Number(t.heartbeat_count || 0),
        last_ip: t.last_ip || null,
        user_agent: t.user_agent || null,
        last_path: t.last_path || null,
      };
    });

    res.json({ tracks: out, window_ms: ONLINE_WINDOW_MS, ttl_hours: 24 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

