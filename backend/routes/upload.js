const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');
const c = require('../controllers/uploadController');
const { protect, adminOnly } = require('../middleware/auth');

const videoDir = path.join(__dirname, '../uploads/videos');
const imageDir = path.join(__dirname, '../uploads/images');
const pdfDir = path.join(__dirname, '../uploads/pdfs');
if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });
if (!fs.existsSync(imageDir)) fs.mkdirSync(imageDir, { recursive: true });
if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });

const videoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, videoDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '') || '.mp4';
    cb(null, `${randomUUID()}${ext}`);
  },
});

const videoUpload = multer({
  storage: videoStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      /^video\//.test(file.mimetype) ||
      /\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(file.originalname || '');
    if (ok) cb(null, true);
    else cb(new Error('Only video files are allowed'));
  },
});

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, imageDir),
  filename: (_req, file, cb) => {
    let ext = path.extname(file.originalname || '').toLowerCase();
    if (!/\.(jpe?g|png|gif|webp|svg|ico)$/i.test(ext)) ext = '.jpg';
    cb(null, `${randomUUID()}${ext}`);
  },
});

const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      /^image\/(jpeg|png|gif|webp|svg\+xml|x-icon|vnd\.microsoft\.icon|pjpeg)$/.test(file.mimetype) ||
      file.mimetype === 'image/svg+xml' ||
      file.mimetype === 'image/jpg';
    if (ok) cb(null, true);
    else cb(new Error('Only image files (JPEG, PNG, WebP, GIF, SVG, ICO) are allowed'));
  },
});

const pdfStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, pdfDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() === '.pdf' ? '.pdf' : '.pdf';
    cb(null, `${randomUUID()}${ext}`);
  },
});

const pdfUpload = multer({
  storage: pdfStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = String(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    const ok =
      mime === 'application/pdf' ||
      mime === 'application/x-pdf' ||
      mime === 'application/acrobat' ||
      name.endsWith('.pdf') ||
      ((mime === 'application/octet-stream' || mime === 'binary/octet-stream') && name.endsWith('.pdf'));
    if (ok) cb(null, true);
    else cb(new Error('Only PDF files are allowed (.pdf). If your browser sends a generic type, ensure the file ends with .pdf'));
  },
});

function handleMulterError(uploadMiddleware) {
  return (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message || 'Upload rejected' });
      next();
    });
  };
}

router.post('/video', protect, adminOnly, handleMulterError(videoUpload.single('video')), c.uploadVideo);
router.post('/pdf', protect, adminOnly, handleMulterError(pdfUpload.single('pdf')), c.uploadPdf);
router.post('/image', protect, adminOnly, handleMulterError(imageUpload.single('image')), c.uploadImage);

module.exports = router;
