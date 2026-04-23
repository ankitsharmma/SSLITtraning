# Search Engine Optimization (SEO) — Step-by-Step Guide

This guide outlines a structured approach to improving organic visibility in Google Search for this application (Vite + React single-page application). It assumes deployment to a **production domain** served over **HTTPS**.

**Disclaimer:** Search rankings cannot be guaranteed. The following practices support **discovery**, **relevance**, and **trust**; actual positions depend on query competition, content depth, site authority, and elapsed time.

---

## Executive summary

1. Configure **`VITE_SITE_URL`**, run **`npm run build`**, and deploy so canonical URLs, Open Graph metadata, and **`sitemap.xml`** are correct.  
2. Publish an accurate **`Sitemap`** directive in **`robots.txt`**.  
3. Verify the property in **Google Search Console** and submit the sitemap.  
4. Invest in **unique, useful content** for each high-value URL (courses, services, core pages).  
5. Maintain **technical health** (mobile usability, performance, Core Web Vitals) and review GSC **monthly**.

Organic growth typically unfolds over **weeks to months**; consistency matters more than one-off changes.

---

## Phase 0 — Implemented capabilities in this repository

The items below are already integrated; use them as the technical baseline.

| Capability | Location / mechanism |
|------------|----------------------|
| Per-route **title**, **meta description**, **Open Graph** and **Twitter** cards | `src/components/Seo.tsx` (consumed by page components) |
| **Canonical URLs** and default share imagery | `src/lib/seo.ts` — requires **`VITE_SITE_URL`** in production |
| **`noindex`** for non-marketing or sensitive flows | Cart, checkout, authentication, student and admin dashboards, selected error states |
| **JSON-LD** (`WebSite`, `Organization`) on the home page | `src/pages/Home.tsx` |
| Default document metadata in the static shell | `index.html` |
| **Post-build XML sitemap** | `npm run build` invokes `scripts/generate-sitemap.mjs`, which writes **`dist/sitemap.xml`** when **`VITE_SITE_URL`** is defined |
| **`robots.txt`** (static asset) | `public/robots.txt` — the live **`Sitemap:`** entry must be added for your domain |

---

## Phase 1 — Canonical host, TLS, and URL consistency

1. Designate a **single canonical hostname** (either `https://www.example.com` or `https://example.com`). Avoid presenting both as equivalent without redirects.
2. Serve the entire site over **HTTPS**; eliminate **mixed content** (e.g. HTTP assets on HTTPS pages).
3. Configure **301 permanent redirects** from the non-canonical host to the canonical host (commonly implemented at the reverse proxy — refer to `DEPLOYMENT.md` or your infrastructure provider).
4. Align **trailing-slash behavior** with the application (this project uses paths such as `/courses` without a trailing slash). Ensure the server, internal links, and marketing URLs follow the same convention.

---

## Phase 2 — Environment configuration and production builds

1. Create or update **`.env.production`** at the **frontend repository root** (alongside `package.json`).
2. Set the public site origin **without** a trailing slash:

   ```env
   VITE_SITE_URL=https://your-domain.com
   ```

3. **Optional but recommended:** specify an absolute URL to a raster social image (PNG or JPEG, approximately **1200×630** pixels) for richer link previews:

   ```env
   VITE_OG_IMAGE_URL=https://your-domain.com/og-image.png
   ```

4. Execute a clean production build and deploy the resulting artefacts (e.g. **`dist/`**, or your containerised pipeline):

   ```bash
   npm run build
   ```

5. Validate post-deployment: request `https://your-domain.com/sitemap.xml`. A **404** response usually indicates that **`VITE_SITE_URL`** was omitted at build time or **`dist/sitemap.xml`** was not published.

Variable definitions are mirrored in **`.env.example`** for reference.

---

## Phase 3 — `robots.txt` and the XML sitemap

1. Edit **`public/robots.txt`**.
2. Insert a fully qualified sitemap URL (replace the placeholder with your production origin):

   ```txt
   Sitemap: https://your-domain.com/sitemap.xml
   ```

3. Redeploy so **`/robots.txt`** is served from the site root.

**Scope note:** The generator currently enumerates primary marketing paths (home, courses listing, services listing, about, contact, certificate verification). Individual dynamic records (e.g. each course, service, or team profile) are **not** yet emitted automatically; crawlers may still reach them through **internal linking**. For large inventories, a **server-generated sitemap** is a logical future enhancement.

---

## Phase 4 — Google Search Console

1. Open [Google Search Console](https://search.google.com/search-console).
2. Register a property:
   - **Domain** property (preferred for full coverage): verify via **DNS**.
   - **URL-prefix** property: quicker setup, limited to the specified protocol and host.
3. Complete **ownership verification**.
4. Under **Sitemaps**, submit `sitemap.xml` (relative) or the absolute sitemap URL.
5. Monitor, over subsequent weeks:
   - **Indexing** and **Page** reports  
   - **Experience** (including Core Web Vitals, where available)  
   - **Performance** (queries, impressions, clicks, average position)  

Remediate reported issues such as crawl errors, **robots** blocks, redirect chains, and soft 404s without delay.

---

## Phase 5 — On-page optimization and content strategy

Apply the following to each strategically important URL (home, course detail, service detail, about, contact, and comparable landing pages).

1. **Focus:** One primary intent per page; the **H1** should reflect the topic users are likely to query.
2. **Metadata uniqueness:** Titles and descriptions supplied through **`<Seo />`** and CMS fields should not be duplicated verbatim across the catalog.
3. **Substantive copy:** Include learning outcomes, syllabus structure, duration, difficulty, prerequisites, FAQs, and credible instructor or institutional signals. Thin or boilerplate pages underperform.
4. **Internal linking:** Cross-link related offerings; navigation and footer structures should reinforce priority destinations.
5. **Imagery:** Provide meaningful **`alt`** text where it aids accessibility and topical relevance; compress large raster assets.
6. **Heading hierarchy:** Use a single **H1** per view, with **H2** / **H3** for sections; avoid skipping levels solely for visual styling.

---

## Phase 6 — Technical quality and Core Web Vitals

1. **Mobile experience:** Validate layout, typography, and touch targets on physical devices.
2. **Performance:** Defer or lazy-load non-critical media; avoid oversized hero imagery.
3. **Core Web Vitals:** Review **Lighthouse** in Chrome DevTools and **Search Console → Experience**; regressions should be addressed after major releases.
4. **Single-page application consideration:** While Google generally executes JavaScript, the static payload in **`index.html`** still influences first paint; keep default titles and descriptions accurate.

---

## Phase 7 — Trust, transparency, and compliance (education sector)

1. Maintain accurate **About** and **Contact** content; ensure **NAP** (name, address, phone) and email align across the site and external listings.
2. Publish **privacy** and **terms** documentation where you collect personal data, process payments, or deploy analytics, chat, or marketing cookies.
3. Refrain from manipulative tactics (fabricated reviews, keyword stuffing); such practices risk **manual penalties** and reputational damage.

---

## Phase 8 — Analytics (optional)

1. Provision a **Google Analytics 4** property.
2. Expose the measurement ID in production:

   ```env
   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

3. Combine **Search Console** (search demand and visibility) with **GA4** (on-site engagement and conversions) for a complete funnel view.

---

## Phase 9 — Off-site authority and brand (long-term)

1. **Earned backlinks:** Pursue legitimate citations from partners, industry publications, and reputable directories; avoid paid link schemes.
2. **Brand awareness:** Social and community channels support discovery and branded search volume; prioritise authentic engagement.
3. **Local presence:** If you operate a physical campus, claim and maintain a **Google Business Profile** with consistent NAP data.

---

## Phase 10 — Monthly maintenance checklist

- [ ] Review Search Console for new indexing or manual-action notices  
- [ ] Audit internal and external links for **404** or redirect issues  
- [ ] Identify URLs with high impressions but low CTR; refine titles and snippets  
- [ ] Rebuild and redeploy after changes to **`VITE_SITE_URL`** or global meta defaults  
- [ ] Compare period-over-period **clicks**, **impressions**, and **average position** in GSC  

---

## Repository reference

| Path | Responsibility |
|------|----------------|
| `src/components/Seo.tsx` | Document head management per route |
| `src/lib/seo.ts` | Canonical base URL, defaults, description truncation |
| `index.html` | Pre-hydration title and description |
| `public/robots.txt` | Crawler directives and sitemap declaration |
| `scripts/generate-sitemap.mjs` | Emits **`dist/sitemap.xml`** when **`VITE_SITE_URL`** is present |
| `.env.example` | Documents **`VITE_SITE_URL`**, **`VITE_OG_IMAGE_URL`**, **`VITE_GA_MEASUREMENT_ID`** |

---

## Authoritative external resources

- [Google Search Central — SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)  
- [Google Search Console Help](https://support.google.com/webmasters/)  
- [Sitemaps.org — Protocol](https://www.sitemaps.org/)  
- [Schema.org](https://schema.org/) — structured data vocabulary  
