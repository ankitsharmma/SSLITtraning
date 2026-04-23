const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');

// Get single quiz (questions included) — must stay behind /course, /admin, /attempt, /attempts routes
exports.getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    res.json(quiz);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get quizzes for a course
exports.getQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ course_id: req.params.courseId, is_active: true });
    res.json(quizzes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all quizzes (admin)
exports.getAllQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find().populate('course_id', 'title');
    res.json(quizzes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create quiz (admin)
exports.createQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.create(req.body);
    res.status(201).json(quiz);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update quiz (admin)
exports.updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    res.json(quiz);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete quiz (admin)
exports.deleteQuiz = async (req, res) => {
  try {
    await Quiz.findByIdAndDelete(req.params.id);
    res.json({ message: 'Quiz deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Submit quiz attempt (supports ordered array OR [{ question_id, selected }])
exports.submitAttempt = async (req, res) => {
  try {
    const { quiz_id, answers } = req.body;
    const quiz = await Quiz.findById(quiz_id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    const questions = quiz.questions || [];
    let score = 0;
    let total_points = 0;

    const isKeyed =
      Array.isArray(answers) &&
      answers.length > 0 &&
      answers.every((a) => a && typeof a === 'object' && ('selected' in a || 'question_id' in a));

    questions.forEach((q, i) => {
      const pts = q.points || 1;
      total_points += pts;
      let selected = null;
      if (isKeyed) {
        const qid = q._id ? q._id.toString() : String(i);
        const entry = answers.find(
          (a) =>
            String(a.question_id) === qid ||
            (q._id && String(a.question_id) === String(q._id)) ||
            String(a.question_id) === String(i)
        );
        if (entry) selected = entry.selected;
      } else if (Array.isArray(answers)) {
        selected = answers[i];
      }
      if (selected !== undefined && selected !== null && Number(selected) === Number(q.correct_option)) {
        score += pts;
      }
    });

    const percentage = total_points > 0 ? Math.round((score / total_points) * 100) : 0;
    const passed = percentage >= (quiz.pass_percentage || 60);

    const attempt = await QuizAttempt.create({
      user_id: req.user._id, quiz_id, answers, score, total_points, percentage, passed, completed_at: new Date(),
    });
    res.status(201).json(attempt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get user attempts
exports.getMyAttempts = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ user_id: req.user._id }).populate('quiz_id');
    res.json(attempts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
