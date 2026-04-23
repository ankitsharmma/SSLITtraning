const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Lesson = require('../models/Lesson');
const LessonCompletion = require('../models/LessonCompletion');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

function setStreamCors(req, res) {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length, Content-Type');
}

/** Parse first Range header; returns { start, end } or null (invalid) or undefined (send full file). */
function parseFirstByteRange(rangeHeader, fileSize) {
  if (!rangeHeader || !/^bytes=/i.test(rangeHeader)) return undefined;
  const part = String(rangeHeader).replace(/^bytes=/i, '').split(',')[0].trim();
  const dash = part.indexOf('-');
  if (dash < 0) return null;
  const startStr = part.slice(0, dash);
  const endStr = part.slice(dash + 1);
  if (startStr === '' && endStr === '') return null;
  if (startStr === '') {
    const suffixLen = parseInt(endStr, 10);
    if (Number.isNaN(suffixLen) || suffixLen <= 0) return null;
    const start = Math.max(0, fileSize - suffixLen);
    return { start, end: fileSize - 1 };
  }
  const start = parseInt(startStr, 10);
  if (Number.isNaN(start) || start < 0 || start >= fileSize) return null;
  let end = endStr === '' ? fileSize - 1 : parseInt(endStr, 10);
  if (Number.isNaN(end)) return null;
  end = Math.min(end, fileSize - 1);
  if (start > end) return null;
  return { start, end };
}

async function userCanAccessLessonMedia(user, lesson) {
  if (user.role === 'admin') return true;
  const lessonCourseId = String(lesson.course_id);
  const rows = await Enrollment.find({ user_id: user._id }).select('course_id').lean();
  return rows.some((row) => String(row.course_id) === lessonCourseId);
}

function resolveUploadsFileUrl(storedUrl, subdir) {
  const raw = String(storedUrl || '');
  const re = new RegExp(`/uploads/${subdir}/([^?#]+)`, 'i');
  const m = raw.match(re);
  if (!m || !m[1] || m[1].includes('..')) return null;
  const safeName = path.basename(m[1]);
  const filePath = path.join(__dirname, '../uploads', subdir, safeName);
  if (!fs.existsSync(filePath)) return null;
  return { filePath, safeName };
}

function mimeForVideo(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.webm') return 'video/webm';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.mkv') return 'video/x-matroska';
  if (ext === '.m4v' || ext === '.mp4') return 'video/mp4';
  return 'application/octet-stream';
}

// Get lessons for a course
exports.getLessons = async (req, res) => {
  try {
    const lessons = await Lesson.find({ course_id: req.params.courseId }).sort({ order_index: 1 });
    res.json(lessons);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create lesson (admin)
exports.createLesson = async (req, res) => {
  try {
    const lesson = await Lesson.create({ ...req.body, course_id: req.params.courseId });
    await Course.findByIdAndUpdate(req.params.courseId, { $inc: { lessons: 1 } });
    res.status(201).json(lesson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update lesson (admin)
exports.updateLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    res.json(lesson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete lesson (admin)
exports.deleteLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    await Lesson.findByIdAndDelete(req.params.id);
    await Course.findByIdAndUpdate(lesson.course_id, { $inc: { lessons: -1 } });
    res.json({ message: 'Lesson deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Mark lesson complete
exports.completeLesson = async (req, res) => {
  try {
    const { lesson_id, course_id } = req.body;
    const completion = await LessonCompletion.findOneAndUpdate(
      { user_id: req.user._id, lesson_id },
      { user_id: req.user._id, lesson_id, course_id },
      { upsert: true, new: true }
    );
    res.json(completion);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get completions for user in a course
exports.getCompletions = async (req, res) => {
  try {
    const completions = await LessonCompletion.find({ user_id: req.user._id, course_id: req.params.courseId });
    res.json(completions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

async function resolveVideoStream(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.lessonId)) {
    res.status(400).json({ error: 'Invalid lesson id' });
    return null;
  }
  const lesson = await Lesson.findById(req.params.lessonId).lean();
  if (!lesson || !lesson.video_url) {
    res.status(404).json({ error: 'Lesson or video not found' });
    return null;
  }
  const allowed = await userCanAccessLessonMedia(req.user, lesson);
  if (!allowed) {
    res.status(403).json({ error: 'Not enrolled in this course' });
    return null;
  }
  const resolved = resolveUploadsFileUrl(lesson.video_url, 'videos');
  if (!resolved) {
    res.status(400).json({ error: 'This lesson is not using a server-uploaded protected video file.' });
    return null;
  }
  const stat = fs.statSync(resolved.filePath);
  const mime = mimeForVideo(resolved.safeName);
  return { lesson, filePath: resolved.filePath, mime, fileSize: stat.size };
}

/** HEAD — browsers / players probe range support before GET. */
exports.streamLessonVideoHead = async (req, res) => {
  try {
    setStreamCors(req, res);
    const ctx = await resolveVideoStream(req, res);
    if (!ctx) return;
    res.status(200);
    res.setHeader('Content-Type', ctx.mime);
    res.setHeader('Content-Length', ctx.fileSize);
    res.setHeader('Accept-Ranges', 'bytes');
    res.end();
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
};

/** GET — stream uploaded lesson video (Range-aware). */
exports.streamLessonVideo = async (req, res) => {
  try {
    setStreamCors(req, res);
    const ctx = await resolveVideoStream(req, res);
    if (!ctx) return;

    const { filePath, mime, fileSize } = ctx;
    const range = req.headers.range;
    const parsed = parseFirstByteRange(range, fileSize);

    if (parsed === null) {
      res.status(416);
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }

    if (parsed === undefined) {
      res.status(200);
      res.setHeader('Content-Length', fileSize);
      res.setHeader('Content-Type', mime);
      res.setHeader('Accept-Ranges', 'bytes');
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) res.end();
      });
      return stream.pipe(res);
    }

    const { start, end } = parsed;
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', chunkSize);
    res.setHeader('Content-Type', mime);
    const stream = fs.createReadStream(filePath, { start, end });
    stream.on('error', () => {
      if (!res.headersSent) res.end();
    });
    return stream.pipe(res);
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
};

async function resolveNotesPdf(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.lessonId)) {
    res.status(400).json({ error: 'Invalid lesson id' });
    return null;
  }
  const lesson = await Lesson.findById(req.params.lessonId).lean();
  if (!lesson || !lesson.notes_pdf_url) {
    res.status(404).json({ error: 'Lesson notes not found' });
    return null;
  }
  const allowed = await userCanAccessLessonMedia(req.user, lesson);
  if (!allowed) {
    res.status(403).json({ error: 'Not enrolled in this course' });
    return null;
  }
  const resolved = resolveUploadsFileUrl(lesson.notes_pdf_url, 'pdfs');
  if (!resolved) {
    res.status(400).json({ error: 'Invalid notes file reference' });
    return null;
  }
  const stat = fs.statSync(resolved.filePath);
  return { filePath: resolved.filePath, fileSize: stat.size, title: lesson.title || 'lesson-notes' };
}

exports.streamLessonNotesHead = async (req, res) => {
  try {
    setStreamCors(req, res);
    const ctx = await resolveNotesPdf(req, res);
    if (!ctx) return;
    res.status(200);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', ctx.fileSize);
    res.setHeader('Accept-Ranges', 'bytes');
    res.end();
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
};

exports.streamLessonNotesPdf = async (req, res) => {
  try {
    setStreamCors(req, res);
    const ctx = await resolveNotesPdf(req, res);
    if (!ctx) return;
    const { filePath, fileSize, title } = ctx;
    const safeTitle = String(title).replace(/[^\w\-.\s]/g, '').slice(0, 80) || 'notes';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Disposition', `inline; filename="${safeTitle}.pdf"`);

    const range = req.headers.range;
    const parsed = parseFirstByteRange(range, fileSize);

    if (parsed === null) {
      res.status(416);
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }

    if (parsed === undefined) {
      res.status(200);
      res.setHeader('Content-Length', fileSize);
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) res.end();
      });
      return stream.pipe(res);
    }

    const { start, end } = parsed;
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);
    const stream = fs.createReadStream(filePath, { start, end });
    stream.on('error', () => {
      if (!res.headersSent) res.end();
    });
    return stream.pipe(res);
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
};
