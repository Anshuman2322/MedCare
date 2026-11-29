// Runs after `vite build`: writes dist/sitemap.xml with every public page and
// every published medicine (/medicine/<slug>), so search engines find the
// product pages. The product list comes from the live API (VITE_API_URL).
// If the API can't be reached (e.g. the host is asleep and doesn't wake in
// time), the static public/sitemap.xml already copied into dist stays as it
// is: this script never fails the build.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadEnv } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...loadEnv('production', root, 'VITE_'), ...process.env };
const SITE = String(env.VITE_PUBLIC_SITE_URL || 'https://www.cureneed.com').replace(/\/+$/, '');
const API = String(env.VITE_API_URL || '').replace(/\/+$/, '');
const OUT = path.join(root, 'dist', 'sitemap.xml');

const PAGES = [
  ['/', 'weekly', '1.0'],
  ['/shop', 'daily', '0.9'],
  ['/about', 'monthly', '0.7'],
  ['/faq', 'monthly', '0.7'],
  ['/reviews', 'weekly', '0.6'],
  ['/contact', 'monthly', '0.6'],
  ['/shipping-policy', 'yearly', '0.3'],
  ['/privacy-policy', 'yearly', '0.2'],
  ['/terms-of-service', 'yearly', '0.2'],
];

const xmlEscape = (value) => String(value).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

async function fetchMedicines() {
  if (!/^https?:\/\//.test(API)) throw new Error('VITE_API_URL is not an absolute URL');
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(`${API}/api/medicines`, { signal: AbortSignal.timeout(40_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json();
      if (!Array.isArray(list)) throw new Error('unexpected response');
      return list;
    } catch (error) {
      lastError = error;
      console.warn(`[sitemap] attempt ${attempt} failed: ${error.message}`);
    }
  }
  throw lastError;
}

try {
  const medicines = await fetchMedicines();
  const products = medicines
    .filter((m) => m && m.slug && m.isPublished !== false)
    .map((m) => ({ loc: `/medicine/${encodeURIComponent(m.slug)}`, lastmod: m.updatedAt ? new Date(m.updatedAt).toISOString().slice(0, 10) : '' }));
  const urls = [
    ...PAGES.map(([loc, changefreq, priority]) => `  <url>\n    <loc>${xmlEscape(SITE + loc)}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`),
    ...products.map(({ loc, lastmod }) => `  <url>\n    <loc>${xmlEscape(SITE + loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`),
  ];
  fs.writeFileSync(OUT, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  console.log(`[sitemap] wrote ${PAGES.length} pages + ${products.length} medicines to dist/sitemap.xml`);
} catch (error) {
  console.warn(`[sitemap] kept the static sitemap (product URLs not added): ${error.message}`);
}
