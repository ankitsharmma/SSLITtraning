import { useState, useEffect, useCallback } from "react";
import { cmsApi } from "@/lib/api";
import { CMS_FALLBACK_SITE } from "@/data/cmsFallback";

export type SiteThemeMode = "system" | "light" | "dark";

export type SiteSettingsPublic = {
  site_name: string;
  contact_email: string;
  phone: string;
  address: string;
  office_hours: string;
  logo_url: string;
  favicon_url: string;
  whatsapp_phone: string;
  whatsapp_prefill_message: string;
  chat_welcome_message: string;
  whatsapp_group_invite_url: string;
  site_theme: SiteThemeMode;
  font_heading: string;
  font_body: string;
  color_primary_hex: string;
  color_accent_hex: string;
  hide_chat_bar: boolean;
  hide_home_offers: boolean;
  hide_home_testimonials: boolean;
  hide_nav_services: boolean;
  hide_nav_about: boolean;
  hide_about_team: boolean;
};

const defaults: SiteSettingsPublic = {
  site_name: CMS_FALLBACK_SITE.site_name,
  contact_email: CMS_FALLBACK_SITE.contact_email,
  phone: CMS_FALLBACK_SITE.phone,
  address: CMS_FALLBACK_SITE.address,
  office_hours: CMS_FALLBACK_SITE.office_hours,
  logo_url: CMS_FALLBACK_SITE.logo_url,
  favicon_url: CMS_FALLBACK_SITE.favicon_url,
  whatsapp_phone: "",
  whatsapp_prefill_message: "",
  chat_welcome_message: "",
  whatsapp_group_invite_url: "",
  site_theme: "system",
  font_heading: "",
  font_body: "",
  color_primary_hex: "",
  color_accent_hex: "",
  hide_chat_bar: false,
  hide_home_offers: false,
  hide_home_testimonials: false,
  hide_nav_services: false,
  hide_nav_about: false,
  hide_about_team: false,
};

function parseTheme(v: unknown): SiteThemeMode {
  if (v === "light" || v === "dark" || v === "system") return v;
  return "system";
}

function mapApiToSettings(s: Record<string, unknown>): SiteSettingsPublic {
  return {
    site_name: (s.site_name as string) || defaults.site_name,
    contact_email: (s.contact_email as string) || defaults.contact_email,
    phone: (s.phone as string) || defaults.phone,
    address: (s.address as string) || defaults.address,
    office_hours: (s.office_hours as string) || defaults.office_hours,
    logo_url: typeof s.logo_url === "string" ? s.logo_url : "",
    favicon_url: typeof s.favicon_url === "string" ? s.favicon_url : "",
    whatsapp_phone: typeof s.whatsapp_phone === "string" ? s.whatsapp_phone : "",
    whatsapp_prefill_message: typeof s.whatsapp_prefill_message === "string" ? s.whatsapp_prefill_message : "",
    chat_welcome_message: typeof s.chat_welcome_message === "string" ? s.chat_welcome_message : "",
    whatsapp_group_invite_url: typeof s.whatsapp_group_invite_url === "string" ? s.whatsapp_group_invite_url : "",
    site_theme: parseTheme(s.site_theme),
    font_heading: typeof s.font_heading === "string" ? s.font_heading : "",
    font_body: typeof s.font_body === "string" ? s.font_body : "",
    color_primary_hex: typeof s.color_primary_hex === "string" ? s.color_primary_hex : "",
    color_accent_hex: typeof s.color_accent_hex === "string" ? s.color_accent_hex : "",
    hide_chat_bar: s.hide_chat_bar === true || s.hide_chat_bar === "true",
    hide_home_offers: s.hide_home_offers === true || s.hide_home_offers === "true",
    hide_home_testimonials: s.hide_home_testimonials === true || s.hide_home_testimonials === "true",
    hide_nav_services: s.hide_nav_services === true || s.hide_nav_services === "true",
    hide_nav_about: s.hide_nav_about === true || s.hide_nav_about === "true",
    hide_about_team: s.hide_about_team === true || s.hide_about_team === "true",
  };
}

/** Fired after admin saves site settings so other tabs / public shell refetch. */
export const SITE_SETTINGS_UPDATED_EVENT = "site-settings-updated";

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettingsPublic>(defaults);

  const load = useCallback(() => {
    cmsApi
      .getSiteSettings()
      .then((s: Record<string, unknown>) => setSettings(mapApiToSettings(s)))
      .catch(() => setSettings(defaults));
  }, []);

  useEffect(() => {
    load();
    const onVis = () => {
      if (document.visibilityState === "visible") load();
    };
    const onUpdated = () => load();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    };
  }, [load]);

  return settings;
}
