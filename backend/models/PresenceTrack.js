const mongoose = require('mongoose');

/**
 * 24h rolling presence tracking (admin reporting).
 * TTL is based on `last_seen_at`, so records auto-expire after 24 hours of inactivity.
 */
const presenceTrackSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    first_seen_at: { type: Date, required: true, default: Date.now },
    last_seen_at: { type: Date, required: true, default: Date.now, index: true },
    last_ip: { type: String, default: null },
    user_agent: { type: String, default: null },
    last_path: { type: String, default: null },
    heartbeat_count: { type: Number, default: 0 },
  },
  { timestamps: true }
);

presenceTrackSchema.index({ user_id: 1 }, { unique: true });
presenceTrackSchema.index({ last_seen_at: 1 }, { expireAfterSeconds: 60 * 60 * 24 });

module.exports = mongoose.model('PresenceTrack', presenceTrackSchema);

