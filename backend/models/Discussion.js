const mongoose = require('mongoose');

const discussionSchema = new mongoose.Schema({
  course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  parent_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Discussion', default: null },
  title: { type: String, default: null },
  content: { type: String, required: true },
  is_pinned: { type: Boolean, default: false },
  is_resolved: { type: Boolean, default: false },
  upvotes: { type: Number, default: 0 },
  upvoted_by: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

module.exports = mongoose.model('Discussion', discussionSchema);
