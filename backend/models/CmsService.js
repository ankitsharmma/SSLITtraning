const mongoose = require('mongoose');

const cmsServiceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, index: true },
    description: { type: String, default: '' },
    features: { type: [String], default: [] },
    icon: { type: String, default: 'Code' },
    image: { type: String, default: '' },
    detail: { type: String, default: '' },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CmsService', cmsServiceSchema);
