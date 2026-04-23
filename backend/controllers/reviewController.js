const Review = require('../models/Review');

exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ course_id: req.params.courseId, is_approved: true })
      .populate('user_id', 'full_name avatar_url');
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createReview = async (req, res) => {
  try {
    const { course_id, rating, review } = req.body;
    const rev = await Review.findOneAndUpdate(
      { user_id: req.user._id, course_id },
      { user_id: req.user._id, course_id, rating, review, is_approved: true },
      { upsert: true, new: true }
    );
    res.status(201).json(rev);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.approveReview = async (req, res) => {
  try {
    const rev = await Review.findByIdAndUpdate(req.params.id, { is_approved: true }, { new: true });
    res.json(rev);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find().populate('user_id', 'full_name email').populate('course_id', 'title');
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
