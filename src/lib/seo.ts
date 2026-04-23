import { CMS_FALLBACK_SITE } from "@/data/cmsFallback";

export const SITE_NAME = CMS_FALLBACK_SITE.site_name;

export const DEFAULT_DESCRIPTION =
  "IT training and certification in web development, cloud, DevOps, cybersecurity, and data science. Live mentorship, hands-on projects, and job-ready skills.";

function trimBase(url: string): string {
  return url.replace(/\/$/, "");
}

/** Set `VITE_SITE_URL` in `.env.production` (e.g. https://yourdomain.com) for correct canonical & OG URLs when JS runs. */
export function getSiteUrl(): string {
  const env = import.meta.env.VITE_SITE_URL as string | undefined;
  if (env && env.trim()) return trimBase(env.trim());
  if (typeof window !== "undefined") return trimBase(window.location.origin);
  return "";
}

export function absoluteUrl(pathname: string): string {
  const base = getSiteUrl();
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (!base) return path;
  return `${base}${path}`;
}

export function getDefaultOgImageUrl(): string {
  const custom = (import.meta.env.VITE_OG_IMAGE_URL as string | undefined)?.trim();
  if (custom) return custom;
  const base = getSiteUrl();
  if (base) return `${base}/favicon.svg`;
  return "";
}

export function truncateMeta(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).trimEnd()}…`;
}

export function plainTextFromHtml(html: string, maxLen = 158): string {
  if (!html) return "";
  const t = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return truncateMeta(t, maxLen);
}
