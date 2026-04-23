const { maybeTranscodeUploadedVideo } = require('../utils/transcodeVideo');

/**
 * Multer attaches req.file. Returns public URL for stored video or image.
 */
function fileResponse(req, res, subdir) {
  if (!req.file) return res.status(400).json({ error: 'No file received' });
  const publicBase = (process.env.API_PUBLIC_URL || 'http://localhost:5000').replace(/\/$/, '');
  const rel = `/uploads/${subdir}/${req.file.filename}`;
  const url = `${publicBase}${rel}`;
  res.status(201).json({ url, path: rel, filename: req.file.filename });
}

exports.uploadVideo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file received' });
    const converted = await maybeTranscodeUploadedVideo(req.file.path);
    if (converted) {
      req.file.path = converted.finalPath;
      req.file.filename = converted.filename;
    }
    return fileResponse(req, res, 'videos');
  } catch (error) {
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
};

exports.uploadImage = (req, res) => {
  try {
    return fileResponse(req, res, 'images');
  } catch (error) {
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
};

exports.uploadPdf = (req, res) => {
  try {
    return fileResponse(req, res, 'pdfs');
  } catch (error) {
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
};
