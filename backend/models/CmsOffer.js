const mongoose = require('mongoose');

const cmsOfferSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    badge: { type: String, default: '' },
    cta_label: { type: String, default: 'View courses' },
    cta_link: { type: String, default: '/courses' },
    image: { type: String, default: '' },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    valid_until: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CmsOffer', cmsOfferSchema);
