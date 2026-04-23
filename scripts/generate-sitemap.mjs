import { readFileSync, writeFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

let base = (process.env.VITE_SITE_URL || "").trim();
if (!base) {
  const envProd = join(root, ".env.production");
  if (existsSync(envProd)) {
    const txt = readFileSync(envProd, "utf8");
    const m = txt.match(/^\s*VITE_SITE_URL\s*=\s*(.+)$/m);
    if (m) base = m[1].trim().replace(/^["']|["']$/g, "");
  }
}

if (!base) {
  console.warn("generate-sitemap: VITE_SITE_URL not set; skip dist/sitemap.xml");
  process.exit(0);
}

base = base.replace(/\/$/, "");
const dist = join(root, "dist");
if (!existsSync(dist)) {
  console.warn("generate-sitemap: dist/ missing; skip");
  process.exit(0);
}

const paths = ["/", "/courses", "/services", "/about", "/contact", "/verify"];
const loc = (p) => (p === "/" ? `${base}/` : `${base}${p}`);

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (p) =>
      `  <url><loc>${loc(p)}</loc><changefreq>weekly</changefreq><priority>${p === "/" ? "1.0" : "0.8"}</priority></url>`
  )
  .join("\n")}
</urlset>
`;

writeFileSync(join(dist, "sitemap.xml"), xml, "utf8");
console.log("Wrote dist/sitemap.xml");
