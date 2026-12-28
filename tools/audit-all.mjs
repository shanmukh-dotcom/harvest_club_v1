// tools/audit-all.mjs
// Full cross-page QA audit across all existing site pages at 1440x960, 1920x925, 1536x730, and 1366x650.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PAGES = ['index.html', 'about.html', 'journey.html', 'events.html', 'people.html', 'gallery.html', 'collaborations.html'];
if (fs.existsSync(path.join(ROOT, 'contact.html'))) PAGES.push('contact.html');

const VIEWPORTS = [
  [1440, 960],
  [1920, 925],
  [1536, 730],
  [1366, 650],
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  const filePath = path.join(ROOT, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const report = {};

try {
  for (const pg of PAGES) {
    report[pg] = { viewports: {}, brokenLinks: [], brokenImages: [], consoleErrors: [], failedReqs: [], pos: {} };
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') report[pg].consoleErrors.push(m.text()); });
    page.on('requestfailed', (r) => report[pg].failedReqs.push(`${r.url()} (${r.failure()?.errorText})`));

    await page.goto(`${base}/${pg}`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.waitForTimeout(400);

    // 1. Check all internal links
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({
      text: (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '),
      href: a.getAttribute('href') || '',
    })));
    for (const { text, href } of hrefs) {
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
      const target = path.join(ROOT, href.split('#')[0].split('?')[0]);
      if (!fs.existsSync(target)) {
        report[pg].brokenLinks.push(`${text} -> ${href}`);
      }
    }

    // 2. Check all images
    const badImgs = await page.evaluate(() => [...document.querySelectorAll('img')]
      .filter(img => {
        const st = getComputedStyle(img);
        return st.display !== 'none' && (!img.complete || img.naturalWidth === 0);
      })
      .map(img => img.getAttribute('src')));
    report[pg].brokenImages = badImgs;

    // 3. Check every viewport
    for (const [vw, vh] of VIEWPORTS) {
      await page.setViewportSize({ width: vw, height: vh });
      await page.waitForTimeout(180);
      const m = await page.evaluate(() => {
        const doc = document.documentElement;
        const stage = document.getElementById('stage');
        const s = parseFloat(doc.style.getPropertyValue('--stage-scale')) || 1;
        const box = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            x: +(r.left / s).toFixed(1),
            y: +(r.top / s).toFixed(1),
            w: +(r.width / s).toFixed(1),
            h: +(r.height / s).toFixed(1),
            b: +(r.bottom / s).toFixed(1),
            r: +(r.right / s).toFixed(1),
          };
        };
        const stageH = parseFloat(stage.style.height) || 960;
        const stageW = parseFloat(stage.style.width) || 1440;
        const hdr = box('.site-header');
        const brands = box('.header-brands');
        const nav = box('.header-nav');
        const join = box('.btn-join-header');
        const rail = box('.social-rail');
        const stats = box('.stats-band');
        const presLogo = box('.brand-presidency-img');
        const presTag = box('.brand-presidency-tagline');
        const bc = box('.breadcrumb');
        const clipped = [];
        const sels = 'header, .breadcrumb, .stats-band, .btn-join-header, .btn-hamburger, .nav-link, .stats-ideas-mark';
        for (const el of stage.querySelectorAll(sels)) {
          const r = el.getBoundingClientRect();
          if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
            clipped.push(`${el.className}:[${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
          }
        }
        // Nav link overlap check
        const navLinks = [...document.querySelectorAll('.header-nav .nav-link')].map(el => ({ t: el.textContent.trim(), r: el.getBoundingClientRect() }));
        let navOverlap = false;
        for (let i = 0; i < navLinks.length - 1; i++) {
          if (navLinks[i].r.right > navLinks[i + 1].r.left + 0.5) navOverlap = true;
        }
        // Brand tagline vs nav overlap check
        const tagEl = document.querySelector('[class*="brand-tagline-"]');
        const tagNavOverlap = Boolean(tagEl && nav && (() => {
          const tr = tagEl.getBoundingClientRect();
          const nr = document.querySelector('.header-nav').getBoundingClientRect();
          return tr.right > nr.left + 0.5 && tr.bottom > nr.top + 0.5 && tr.top < nr.bottom - 0.5;
        })());

        return {
          stageW: Math.round(stageW),
          stageH: Math.round(stageH),
          scrollOk: doc.scrollWidth <= window.innerWidth && doc.scrollHeight <= window.innerHeight,
          hdrH: hdr?.h,
          brandsY: brands?.y,
          presLogoY: presLogo?.y,
          presLogoH: presLogo?.h,
          presTagB: presTag?.b,
          navX: nav?.x,
          navY: nav?.y,
          joinR: join?.r,
          joinY: join?.y,
          railX: rail?.x,
          railY: rail?.y,
          railW: rail?.w,
          statsX: stats?.x,
          statsY: stats?.y,
          statsB: stats?.b,
          statsH: stats?.h,
          bottomGap: stats ? +(stageH - stats.b).toFixed(1) : null,
          bcTop: bc?.y,
          navOverlap,
          tagNavOverlap,
          clipped,
        };
      });
      report[pg].viewports[`${vw}x${vh}`] = m;
      if (vw === 1440 && vh === 960) report[pg].pos = m;
    }

    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(JSON.stringify(report, null, 2));
