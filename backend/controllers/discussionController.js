const Discussion = require('../models/Discussion');

exports.getPosts = async (req, res) => {
  try {
    const posts = await Discussion.find({ course_id: req.params.courseId, parent_id: null })
      .populate('user_id', 'full_name avatar_url').sort({ is_pinned: -1, createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getReplies = async (req, res) => {
  try {
    const replies = await Discussion.find({ parent_id: req.params.postId })
      .populate('user_id', 'full_name avatar_url').sort({ createdAt: 1 });
    res.json(replies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createPost = async (req, res) => {
  try {
    const post = await Discussion.create({ ...req.body, user_id: req.user._id });
    const populated = await post.populate('user_id', 'full_name avatar_url');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.upvote = async (req, res) => {
  try {
    const post = await Discussion.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const idx = post.upvoted_by.indexOf(req.user._id);
    if (idx > -1) {
      post.upvoted_by.splice(idx, 1);
      post.upvotes = Math.max(0, (post.upvotes || 0) - 1);
    } else {
      post.upvoted_by.push(req.user._id);
      post.upvotes = (post.upvotes || 0) + 1;
    }
    await post.save();
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.togglePin = async (req, res) => {
  try {
    const post = await Discussion.findById(req.params.id);
    post.is_pinned = !post.is_pinned;
    await post.save();
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.toggleResolved = async (req, res) => {
  try {
    const post = await Discussion.findById(req.params.id);
    post.is_resolved = !post.is_resolved;
    await post.save();
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    await Discussion.deleteMany({ $or: [{ _id: req.params.id }, { parent_id: req.params.id }] });
    res.json({ message: 'Post deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
