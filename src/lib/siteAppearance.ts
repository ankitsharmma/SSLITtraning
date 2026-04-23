/** Convert #RGB or #RRGGBB to space-separated HSL for `hsl(var(--primary))` style tokens. */
export function hexToHslSpace(hex: string): string | null {
  let h = hex.replace(/^#/, "").trim();
  if (!h) return null;
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let hue = 0;
  let sat = 0;
  if (max !== min) {
    const d = max - min;
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        hue = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        hue = ((b - r) / d + 2) / 6;
        break;
      default:
        hue = ((r - g) / d + 4) / 6;
    }
  }
  const H = Math.round(hue * 360);
  const S = Math.round(sat * 100);
  const L = Math.round(l * 100);
  return `${H} ${S}% ${L}%`;
}

const FONT_LINK_ID = "site-google-fonts";

function googleFontHref(families: string[]): string | null {
  const uniq = [...new Set(families.map((f) => f.trim()).filter(Boolean))];
  if (uniq.length === 0) return null;
  const parts = uniq.map((name) => {
    const q = name.replace(/\s+/g, "+");
    return `family=${q}:wght@400;500;600;700`;
  });
  return `https://fonts.googleapis.com/css2?${parts.join("&")}&display=swap`;
}

export type SiteAppearanceInput = {
  font_heading?: string;
  font_body?: string;
  color_primary_hex?: string;
  color_accent_hex?: string;
};

/** Apply fonts and brand colors to `document.documentElement`. */
export function applySiteAppearance(s: SiteAppearanceInput): void {
  const root = document.documentElement;

  const fh = (s.font_heading || "").trim();
  const fb = (s.font_body || "").trim();

  if (fh) {
    const safe = fh.replace(/"/g, "").trim();
    root.style.setProperty(
      "--font-heading-stack",
      `"${safe}", ui-sans-serif, system-ui, sans-serif`
    );
  } else {
    root.style.removeProperty("--font-heading-stack");
  }
  if (fb) {
    const safe = fb.replace(/"/g, "").trim();
    root.style.setProperty(
      "--font-body-stack",
      `"${safe}", ui-sans-serif, system-ui, sans-serif`
    );
  } else {
    root.style.removeProperty("--font-body-stack");
  }

  const href = googleFontHref([fh, fb].filter(Boolean));
  let link = document.getElementById(FONT_LINK_ID) as HTMLLinkElement | null;
  if (href) {
    if (!link) {
      link = document.createElement("link");
      link.id = FONT_LINK_ID;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = href;
  } else if (link) {
    link.remove();
  }

  const ph = (s.color_primary_hex || "").trim();
  const ah = (s.color_accent_hex || "").trim();
  const pHsl = ph ? hexToHslSpace(ph) : null;
  const aHsl = ah ? hexToHslSpace(ah) : null;

  if (pHsl) {
    root.style.setProperty("--primary", pHsl);
    root.style.setProperty("--ring", pHsl);
    root.style.setProperty("--sidebar-primary", pHsl);
    root.style.setProperty("--sidebar-ring", pHsl);
  } else {
    root.style.removeProperty("--primary");
    root.style.removeProperty("--ring");
    root.style.removeProperty("--sidebar-primary");
    root.style.removeProperty("--sidebar-ring");
  }
  if (aHsl) {
    root.style.setProperty("--accent", aHsl);
    root.style.setProperty("--electric", aHsl);
  } else {
    root.style.removeProperty("--accent");
    root.style.removeProperty("--electric");
  }
}
