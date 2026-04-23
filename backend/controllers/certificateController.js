const Certificate = require('../models/Certificate');
const { v4: uuidv4 } = require('uuid');

// Issue certificate
exports.issueCertificate = async (req, res) => {
  try {
    const { course_id, course_title, student_name, instructor, category } = req.body;
    const cert_id = `CERT-${uuidv4().slice(0, 8).toUpperCase()}`;
    const certificate = await Certificate.create({
      cert_id, user_id: req.user._id, course_id, course_title, student_name, instructor, category,
    });
    res.status(201).json(certificate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Verify certificate (public)
exports.verifyCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({ cert_id: req.params.certId })
      .select('cert_id student_name course_title instructor category issued_at');
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json(cert);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get user certificates
exports.getMyCertificates = async (req, res) => {
  try {
    const certs = await Certificate.find({ user_id: req.user._id });
    res.json(certs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all certificates (admin)
exports.getAllCertificates = async (req, res) => {
  try {
    const certs = await Certificate.find().populate('user_id', 'full_name email').sort({ createdAt: -1 });
    res.json(certs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete certificate (admin)
exports.deleteCertificate = async (req, res) => {
  try {
    await Certificate.findByIdAndDelete(req.params.id);
    res.json({ message: 'Certificate deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
