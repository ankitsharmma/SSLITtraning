const mongoose = require('mongoose');
const SiteSettings = require('../models/SiteSettings');
const CmsService = require('../models/CmsService');
const CmsTeamMember = require('../models/CmsTeamMember');
const CmsOffer = require('../models/CmsOffer');
const CmsTestimonial = require('../models/CmsTestimonial');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const DEFAULT_SERVICES = [
  {
    title: 'Custom Software Development',
    description:
      'Full-stack web and mobile application development tailored to your business needs. From MVP to enterprise solutions.',
    features: ['React & Node.js Applications', 'Mobile App Development', 'API Development & Integration', 'UI/UX Design'],
    icon: 'Code',
    order: 0,
    detail:
      '<p>We deliver end-to-end software—from discovery and UX to deployment and maintenance. Our teams work in agile sprints with clear milestones.</p>',
  },
  {
    title: 'Cloud Infrastructure & DevOps',
    description:
      'Design, deploy, and manage scalable cloud infrastructure on AWS, Azure, or GCP with CI/CD pipelines.',
    features: ['Cloud Architecture Design', 'Container Orchestration', 'CI/CD Pipeline Setup', '24/7 Monitoring'],
    icon: 'Server',
    order: 1,
    detail: '<p>We help you migrate, scale, and operate reliably in the cloud with infrastructure as code and automated pipelines.</p>',
  },
  {
    title: 'Cybersecurity Services',
    description:
      'Protect your business with comprehensive security audits, penetration testing, and compliance consulting.',
    features: ['Security Audits & Assessments', 'Penetration Testing', 'Compliance (SOC2, ISO 27001)', 'Incident Response Planning'],
    icon: 'Shield',
    order: 2,
    detail: '<p>Security assessments, hardening, and compliance guidance tailored to your industry and risk profile.</p>',
  },
  {
    title: 'Data Analytics & Business Intelligence',
    description:
      'Transform raw data into actionable insights with custom dashboards, reporting, and AI-powered analytics.',
    features: ['Custom Dashboard Development', 'Data Pipeline Architecture', 'Machine Learning Models', 'Business Intelligence Reports'],
    icon: 'BarChart3',
    order: 3,
    detail: '<p>From warehousing to visualization—we build analytics stacks that your team can trust and use daily.</p>',
  },
  {
    title: 'Corporate IT Training',
    description:
      'Upskill your team with customized training programs, workshops, and bootcamps tailored to your tech stack.',
    features: ['Customized Curriculum', 'On-site & Remote Training', 'Team Assessments', 'Certification Programs'],
    icon: 'Users',
    order: 4,
    detail: '<p>Role-based learning paths, hands-on labs, and certification prep for your organization.</p>',
  },
  {
    title: 'IT Consulting & Support',
    description:
      'Strategic technology consulting to optimize your IT infrastructure, reduce costs, and drive digital transformation.',
    features: ['Technology Roadmapping', 'System Integration', 'Managed IT Support', 'Vendor Management'],
    icon: 'Headphones',
    order: 5,
    detail: '<p>Advisory and hands-on support to align technology with business goals.</p>',
  },
];

const DEFAULT_TEAM = [
  {
    name: 'Ahmed Khan',
    role: 'CEO & Founder',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=85&fit=crop&crop=faces',
    bio:
      'Built SSL Cloud from a small training room into a full institute. Former solutions architect; still mentors capstone groups and hiring prep.',
    order: 0,
    detail: '<p>Leading SSL Cloud’s vision and partnerships across the region.</p>',
  },
  {
    name: 'Dr. Priya Sharma',
    role: 'Head of Academics',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=85&fit=crop&crop=faces',
    bio:
      'PhD in CS; ex–Big Tech engineer. Designs curriculum, rubrics, and instructor coaching so courses stay aligned with real interview and job expectations.',
    order: 1,
    detail: '<p>Oversees curriculum quality and instructor development.</p>',
  },
  {
    name: 'David Okonkwo',
    role: 'Lead Instructor — Cloud & DevOps',
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=800&q=85&fit=crop&crop=faces',
    bio:
      'AWS and Kubernetes specialist with production experience in fintech. Classes stress labs, troubleshooting, and outage-style scenarios—not slide-only theory.',
    order: 2,
    detail: '<p>Designs resilient cloud architectures and mentors students through certification prep.</p>',
  },
  {
    name: 'Elena Rodriguez',
    role: 'Career & Placement Lead',
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=800&q=85&fit=crop&crop=faces',
    bio:
      'Partners with hiring managers and alumni on resumes, portfolios, and mock interviews so your skills are backed by a story employers remember.',
    order: 3,
    detail: '<p>Runs placement support and employer outreach for graduating cohorts.</p>',
  },
];

const DEFAULT_TESTIMONIALS = [
  {
    name: 'Rahul Patel',
    role: 'Full-Stack Developer at TechCorp',
    text: "SSL Cloud's bootcamp transformed my career. Within 3 months of completing the program, I landed my dream job.",
    rating: 5,
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
    order: 0,
  },
  {
    name: 'Sarah Kim',
    role: 'Cloud Engineer at AWS',
    text: 'The AWS certification course was incredibly well-structured. The hands-on labs made all the difference in my preparation.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
    order: 1,
  },
  {
    name: 'Marcus Johnson',
    role: 'Security Analyst at CyberDefend',
    text: "Best cybersecurity training I've found online. The instructors are actual industry professionals with real-world experience.",
    rating: 5,
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&q=80',
    order: 2,
  },
];

const DEFAULT_OFFERS = [
  {
    title: 'New Year Bootcamp — 25% off',
    description: 'Enroll in any featured bootcamp before the deadline and save on tuition.',
    badge: 'Limited',
    cta_label: 'Browse courses',
    cta_link: '/courses',
    order: 0,
  },
  {
    title: 'Cloud certification bundle',
    description: 'Combine AWS + DevOps courses with extra lab hours.',
    badge: 'Bundle',
    cta_label: 'View cloud courses',
    cta_link: '/courses',
    order: 1,
  },
  {
    title: 'Refer a friend',
    description: 'Both you and your friend get credits toward your next enrollment.',
    badge: 'Referral',
    cta_label: 'Learn more',
    cta_link: '/contact',
    order: 2,
  },
];

async function ensureSiteSettings() {
  let doc = await SiteSettings.findOne();
  if (!doc) {
    doc = await SiteSettings.create({});
  } else {
    const defaults = {
      site_name: 'SSL Cloud IT Training',
      contact_email: 'info@sslcloud.com',
      phone: '+1 (555) 123-4567',
      address: 'Technology Park, Building A\nSector 62, Noida 201301\nIndia',
      office_hours: 'Monday – Friday: 9:00 AM – 6:00 PM\nSaturday: 10:00 AM – 4:00 PM',
    };
    let changed = false;
    for (const [k, v] of Object.entries(defaults)) {
      if (doc[k] == null || String(doc[k]).trim() === '') {
        doc[k] = v;
        changed = true;
      }
    }
    if (changed) await doc.save();
  }
  return doc;
}

async function ensureServicesSeeded() {
  const n = await CmsService.countDocuments();
  if (n > 0) return;
  const rows = DEFAULT_SERVICES.map((s) => ({
    ...s,
    slug: slugify(s.title),
    published: true,
  }));
  await CmsService.insertMany(rows);
}

async function ensureTeamSeeded() {
  const n = await CmsTeamMember.countDocuments();
  if (n > 0) return;
  const rows = DEFAULT_TEAM.map((t) => ({
    ...t,
    slug: slugify(t.name),
    published: true,
  }));
  await CmsTeamMember.insertMany(rows);
}

async function ensureOffersSeeded() {
  const n = await CmsOffer.countDocuments();
  if (n > 0) return;
  await CmsOffer.insertMany(DEFAULT_OFFERS.map((o, i) => ({ ...o, order: o.order ?? i, published: true })));
}

async function ensureTestimonialsSeeded() {
  const n = await CmsTestimonial.countDocuments();
  if (n > 0) return;
  await CmsTestimonial.insertMany(
    DEFAULT_TESTIMONIALS.map((t, i) => ({ ...t, order: t.order ?? i, published: true }))
  );
}

/** One admin request for Website content (avoids multiple /manage/* paths that some proxies misroute). */
exports.getAdminContentBundle = async (req, res) => {
  try {
    await ensureServicesSeeded();
    await ensureTeamSeeded();
    await ensureOffersSeeded();
    await ensureTestimonialsSeeded();
    const [services, team, offers, testimonials] = await Promise.all([
      CmsService.find().sort({ order: 1, createdAt: 1 }).lean(),
      CmsTeamMember.find().sort({ order: 1, createdAt: 1 }).lean(),
      CmsOffer.find().sort({ order: 1, createdAt: 1 }).lean(),
      CmsTestimonial.find().sort({ order: 1, createdAt: 1 }).lean(),
    ]);
    res.json({ services, team, offers, testimonials });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.getSiteSettings = async (req, res) => {
  try {
    const doc = await ensureSiteSettings();
    const o = doc.toObject ? doc.toObject() : { ...doc };
    res.json(o);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.updateSiteSettings = async (req, res) => {
  try {
    let doc = await SiteSettings.findOne();
    if (!doc) doc = await SiteSettings.create(req.body);
    else {
      const {
        site_name,
        contact_email,
        phone,
        logo_url,
        favicon_url,
        address,
        office_hours,
        whatsapp_phone,
        whatsapp_prefill_message,
        chat_welcome_message,
        whatsapp_group_invite_url,
        site_theme,
        font_heading,
        font_body,
        color_primary_hex,
        color_accent_hex,
        hide_chat_bar,
        hide_home_offers,
        hide_home_testimonials,
        hide_nav_services,
        hide_nav_about,
        hide_about_team,
      } = req.body;
      if (site_name !== undefined) doc.site_name = site_name;
      if (contact_email !== undefined) doc.contact_email = contact_email;
      if (phone !== undefined) doc.phone = phone;
      if (logo_url !== undefined) doc.logo_url = logo_url;
      if (favicon_url !== undefined) doc.favicon_url = favicon_url;
      if (address !== undefined) doc.address = address;
      if (office_hours !== undefined) doc.office_hours = office_hours;
      if (whatsapp_phone !== undefined) doc.whatsapp_phone = whatsapp_phone;
      if (whatsapp_prefill_message !== undefined) doc.whatsapp_prefill_message = whatsapp_prefill_message;
      if (chat_welcome_message !== undefined) doc.chat_welcome_message = chat_welcome_message;
      if (whatsapp_group_invite_url !== undefined) doc.whatsapp_group_invite_url = whatsapp_group_invite_url;
      if (site_theme !== undefined && ['system', 'light', 'dark'].includes(String(site_theme))) doc.site_theme = site_theme;
      if (font_heading !== undefined) doc.font_heading = String(font_heading || '').slice(0, 120);
      if (font_body !== undefined) doc.font_body = String(font_body || '').slice(0, 120);
      if (color_primary_hex !== undefined) doc.color_primary_hex = String(color_primary_hex || '').slice(0, 16);
      if (color_accent_hex !== undefined) doc.color_accent_hex = String(color_accent_hex || '').slice(0, 16);
      if (hide_chat_bar !== undefined) doc.hide_chat_bar = Boolean(hide_chat_bar);
      if (hide_home_offers !== undefined) doc.hide_home_offers = Boolean(hide_home_offers);
      if (hide_home_testimonials !== undefined) doc.hide_home_testimonials = Boolean(hide_home_testimonials);
      if (hide_nav_services !== undefined) doc.hide_nav_services = Boolean(hide_nav_services);
      if (hide_nav_about !== undefined) doc.hide_nav_about = Boolean(hide_nav_about);
      if (hide_about_team !== undefined) doc.hide_about_team = Boolean(hide_about_team);
      await doc.save();
    }
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listServicesPublic = async (req, res) => {
  try {
    await ensureServicesSeeded();
    const list = await CmsService.find({ published: true }).sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.getServicePublic = async (req, res) => {
  try {
    await ensureServicesSeeded();
    const { id } = req.params;
    let doc = null;
    if (mongoose.Types.ObjectId.isValid(id) && id.length === 24) {
      doc = await CmsService.findOne({ _id: id, published: true });
    }
    if (!doc) doc = await CmsService.findOne({ slug: id, published: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listServicesAll = async (req, res) => {
  try {
    await ensureServicesSeeded();
    const list = await CmsService.find().sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.createService = async (req, res) => {
  try {
    const { title, description, features, icon, image, detail, order, published } = req.body;
    if (!title) return res.status(400).json({ error: 'title is required' });
    const slug = req.body.slug || slugify(title);
    const doc = await CmsService.create({
      title,
      slug,
      description: description || '',
      features: Array.isArray(features) ? features : [],
      icon: icon || 'Code',
      image: image || '',
      detail: detail || '',
      order: order ?? 0,
      published: published !== false,
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.updateService = async (req, res) => {
  try {
    const doc = await CmsService.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    const f = ['title', 'slug', 'description', 'features', 'icon', 'image', 'detail', 'order', 'published'];
    f.forEach((k) => {
      if (req.body[k] !== undefined) doc[k] = req.body[k];
    });
    if (req.body.title && !req.body.slug) doc.slug = slugify(req.body.title);
    await doc.save();
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.deleteService = async (req, res) => {
  try {
    await CmsService.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listTeamPublic = async (req, res) => {
  try {
    await ensureTeamSeeded();
    const list = await CmsTeamMember.find({ published: true }).sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.getTeamPublic = async (req, res) => {
  try {
    await ensureTeamSeeded();
    const { id } = req.params;
    let doc = null;
    if (mongoose.Types.ObjectId.isValid(id) && id.length === 24) {
      doc = await CmsTeamMember.findOne({ _id: id, published: true });
    }
    if (!doc) doc = await CmsTeamMember.findOne({ slug: id, published: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listTeamAll = async (req, res) => {
  try {
    await ensureTeamSeeded();
    const list = await CmsTeamMember.find().sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.createTeamMember = async (req, res) => {
  try {
    const { name, role, image, bio, detail, order, published } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    const slug = req.body.slug || slugify(name);
    const doc = await CmsTeamMember.create({
      name,
      slug,
      role: role || '',
      image: image || '',
      bio: bio || '',
      detail: detail || '',
      order: order ?? 0,
      published: published !== false,
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.updateTeamMember = async (req, res) => {
  try {
    const doc = await CmsTeamMember.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    ['name', 'slug', 'role', 'image', 'bio', 'detail', 'order', 'published'].forEach((k) => {
      if (req.body[k] !== undefined) doc[k] = req.body[k];
    });
    if (req.body.name && !req.body.slug) doc.slug = slugify(req.body.name);
    await doc.save();
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.deleteTeamMember = async (req, res) => {
  try {
    await CmsTeamMember.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listOffersPublic = async (req, res) => {
  try {
    await ensureOffersSeeded();
    const list = await CmsOffer.find({ published: true }).sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listOffersAll = async (req, res) => {
  try {
    await ensureOffersSeeded();
    const list = await CmsOffer.find().sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.createOffer = async (req, res) => {
  try {
    const { title, description, badge, cta_label, cta_link, image, order, published, valid_until } = req.body;
    if (!title) return res.status(400).json({ error: 'title is required' });
    const doc = await CmsOffer.create({
      title,
      description: description || '',
      badge: badge || '',
      cta_label: cta_label || 'View courses',
      cta_link: cta_link || '/courses',
      image: image || '',
      order: order ?? 0,
      published: published !== false,
      valid_until: valid_until || null,
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.updateOffer = async (req, res) => {
  try {
    const doc = await CmsOffer.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    ['title', 'description', 'badge', 'cta_label', 'cta_link', 'image', 'order', 'published', 'valid_until'].forEach((k) => {
      if (req.body[k] !== undefined) doc[k] = req.body[k];
    });
    await doc.save();
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.deleteOffer = async (req, res) => {
  try {
    await CmsOffer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listTestimonialsPublic = async (req, res) => {
  try {
    // Do not auto-reseed here — empty list stays empty so admin-controlled content is exact.
    const list = await CmsTestimonial.find({ published: true }).sort({ order: 1, createdAt: 1 }).lean();
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.listTestimonialsAll = async (req, res) => {
  try {
    await ensureTestimonialsSeeded();
    const list = await CmsTestimonial.find().sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.createTestimonial = async (req, res) => {
  try {
    const { name, role, text, image, rating, order, published } = req.body;
    const nameTrim = String(name || '').trim();
    const textTrim = String(text || '').trim();
    if (!nameTrim) return res.status(400).json({ error: 'name is required' });
    if (!textTrim) return res.status(400).json({ error: 'quote text is required' });
    const orderNum = Number(order);
    const doc = await CmsTestimonial.create({
      name: nameTrim,
      role: String(role || '').trim(),
      text: textTrim,
      image: String(image || '').trim(),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      order: Number.isFinite(orderNum) ? orderNum : 0,
      published: published !== false,
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
    const doc = await CmsTestimonial.findById(id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    if (req.body.name !== undefined) doc.name = String(req.body.name).trim();
    if (req.body.role !== undefined) doc.role = String(req.body.role || '').trim();
    if (req.body.text !== undefined) doc.text = String(req.body.text || '').trim();
    if (req.body.image !== undefined) doc.image = String(req.body.image || '').trim();
    if (req.body.published !== undefined) doc.published = Boolean(req.body.published);
    if (req.body.order !== undefined) {
      const o = Number(req.body.order);
      doc.order = Number.isFinite(o) ? o : 0;
    }
    if (req.body.rating !== undefined) {
      doc.rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
    }
    if (!doc.name) return res.status(400).json({ error: 'name is required' });
    if (!doc.text) return res.status(400).json({ error: 'quote text is required' });
    await doc.save();
    res.json(doc);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
    const deleted = await CmsTestimonial.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
