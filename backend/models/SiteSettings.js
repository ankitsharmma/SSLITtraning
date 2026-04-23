const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema(
  {
    site_name: { type: String, default: 'SSL Cloud IT Training' },
    contact_email: { type: String, default: 'info@sslcloud.com' },
    phone: { type: String, default: '+1 (555) 123-4567' },
    logo_url: { type: String, default: '' },
    favicon_url: { type: String, default: '' },
    address: { type: String, default: '' },
    office_hours: { type: String, default: '' },
    whatsapp_phone: { type: String, default: '' },
    whatsapp_prefill_message: { type: String, default: '' },
    chat_welcome_message: { type: String, default: '' },
    /** Community group invite — https://chat.whatsapp.com/... (members join; admin posts in group app) */
    whatsapp_group_invite_url: { type: String, default: '' },

    /** Default UI theme for all visitors (next-themes). */
    site_theme: { type: String, enum: ['system', 'light', 'dark'], default: 'system' },
    /** Google Font family names (e.g. Manrope, Inter). Empty = built-in defaults. */
    font_heading: { type: String, default: '' },
    font_body: { type: String, default: '' },
    /** Brand colors as #RRGGBB; empty = use CSS theme defaults. */
    color_primary_hex: { type: String, default: '' },
    color_accent_hex: { type: String, default: '' },

    hide_chat_bar: { type: Boolean, default: false },
    hide_home_offers: { type: Boolean, default: false },
    hide_home_testimonials: { type: Boolean, default: false },
    hide_nav_services: { type: Boolean, default: false },
    hide_nav_about: { type: Boolean, default: false },
    hide_about_team: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
