import { useEffect, useLayoutEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { applySiteAppearance } from "@/lib/siteAppearance";

/**
 * Syncs CMS site settings to theme mode, Google fonts, and CSS variables (primary/accent).
 * Must render under `ThemeProvider`.
 */
export function SiteAppearanceApply() {
  const site = useSiteSettings();
  const { setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    setTheme(site.site_theme);
  }, [mounted, site.site_theme, setTheme]);

  useLayoutEffect(() => {
    applySiteAppearance({
      font_heading: site.font_heading,
      font_body: site.font_body,
      color_primary_hex: site.color_primary_hex,
      color_accent_hex: site.color_accent_hex,
    });
  }, [site.font_heading, site.font_body, site.color_primary_hex, site.color_accent_hex]);

  return null;
}
