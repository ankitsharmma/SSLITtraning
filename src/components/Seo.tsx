import { Helmet } from "react-helmet-async";
import {
  SITE_NAME,
  DEFAULT_DESCRIPTION,
  absoluteUrl,
  getDefaultOgImageUrl,
  truncateMeta,
} from "@/lib/seo";

export type SeoProps = {
  title?: string;
  description?: string;
  /** Path including leading slash, e.g. `/courses` */
  path?: string;
  noindex?: boolean;
  /** Absolute URL for sharing (course/service hero image) */
  image?: string | null;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

export function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  noindex,
  image,
  jsonLd,
}: SeoProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const desc = truncateMeta(description);
  const canonical = path != null && path !== "" ? absoluteUrl(path) : "";
  const ogImage = (image && image.trim()) || getDefaultOgImageUrl();
  const ldBlocks = jsonLd
    ? Array.isArray(jsonLd)
      ? jsonLd
      : [jsonLd]
    : [];

  return (
    <Helmet prioritizeSeoTags>
      <html lang="en" />
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {canonical.startsWith("http") ? <link rel="canonical" href={canonical} /> : null}
      <meta
        name="robots"
        content={noindex ? "noindex, nofollow" : "index, follow"}
      />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      {canonical.startsWith("http") ? (
        <meta property="og:url" content={canonical} />
      ) : null}
      {ogImage ? <meta property="og:image" content={ogImage} /> : null}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      {ogImage ? <meta name="twitter:image" content={ogImage} /> : null}
      {ldBlocks.map((data, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(data)}
        </script>
      ))}
    </Helmet>
  );
}
