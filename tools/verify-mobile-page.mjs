// tools/verify-mobile-page.mjs — Reusable mobile & tablet QA runner for any page (--page=about.html)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const pageArg = process.argv.find((a) => a.startsWith('--page='));
const PAGE = pageArg ? pageArg.slice(7) : 'about.html';
const SLUG = PAGE.replace('.html', '');
const ROOT = process.cwd();
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/${PAGE}`;

const VIEWPORTS = [
  { w: 360, h: 800 },
  { w: 390, h: 844 },
  { w: 412, h: 915 },
  { w: 844, h: 390 },
  { w: 768, h: 1024 },
];

const browser = await chromium.launch();
const errors = [];
const failed = [];

try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      hasTouch: true,
      isMobile: vp.w < 600,
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${vp.w}x${vp.h}: ${m.text()}`); });
    page.on('requestfailed', (r) => failed.push(`${vp.w}x${vp.h}: ${r.url()} (${r.failure()?.errorText})`));

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.evaluate(async () => {
      const step = Math.max(200, window.innerHeight * 0.7);
      for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 90));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 420));
    });

    const report = await page.evaluate(() => {
      const doc = document.documentElement;
      const stage = document.getElementById('stage');
      const header = document.querySelector('.site-header');

      let minFont = 999;
      let minEl = '';
      const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        const el = n.parentElement;
        if (!el || el.closest('[hidden]') || el.closest('.social-rail') || el.closest('.header-nav')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const fs = parseFloat(cs.fontSize);
        if (fs < minFont) {
          minFont = fs;
          minEl = `${el.className || el.tagName}:${n.nodeValue.trim().slice(0, 22)}`;
        }
      }

      const smallTaps = [];
      for (const el of stage.querySelectorAll('a, button')) {
        if (el.closest('[hidden]') || el.closest('.social-rail') || el.closest('.header-nav') || el.closest('.overlay-backdrop') || el.closest('.drawer-backdrop') || el.closest('.breadcrumb')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (el.classList.contains('brand-presidency') || el.classList.contains('brand-harvest') || el.classList.contains('event-row')) continue;
        if (r.height < 43.5 || r.width < 32) {
          smallTaps.push(`${el.className || el.tagName}(${Math.round(r.width)}x${Math.round(r.height)})`);
        }
      }

      const overflows = [];
      for (const el of stage.querySelectorAll('header, section, article, aside, .stats-band, .mission-band, .wwd-card, .quote-card, .hex-item')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1.5 || r.left < -1.5) {
          overflows.push(`${el.className}(${Math.round(r.left)}..${Math.round(r.right)})`);
        }
      }

      const webpImgs = [...stage.querySelectorAll('img[data-desktop-src]')].map((i) => ({
        src: i.currentSrc.split('/').pop(),
        lazy: i.getAttribute('loading') || '',
      }));

      const hiddenReveals = [...document.querySelectorAll('.m-reveal')].filter((el) => getComputedStyle(el).opacity === '0').length;

      return {
        vw: innerWidth,
        vh: innerHeight,
        scrollW: doc.scrollWidth,
        scrollH: doc.scrollHeight,
        headerH: Math.round(header.getBoundingClientRect().height),
        minFont: Math.round(minFont * 10) / 10,
        minEl,
        smallTaps,
        overflows,
        webpImgs,
        hiddenReveals,
      };
    });

    console.log(`${SLUG} ${vp.w}x${vp.h}:`, JSON.stringify(report));
    await page.screenshot({ path: path.join(OUT, `mobile-${SLUG}-${vp.w}x${vp.h}.png`), fullPage: true });

    if (vp.w === 390 && vp.h === 844) {
      await page.setViewportSize({ width: 1440, height: 960 });
      await page.waitForTimeout(250);
      const widen = await page.evaluate(() => ({
        isMobileClass: document.documentElement.classList.contains('is-mobile-view'),
        stageW: document.getElementById('stage').style.width,
        stageT: document.getElementById('stage').style.transform,
        restoredImgs: [...document.querySelectorAll('img[data-desktop-src]')].every((i) => i.getAttribute('src') === i.dataset.desktopSrc && !i.hasAttribute('srcset')),
        menuHidden: document.getElementById('mobile-menu')?.hasAttribute('hidden'),
        mRevealLeft: document.querySelectorAll('.m-reveal').length,
      }));
      console.log(`${SLUG} WIDEN_1440:`, JSON.stringify(widen));
    }

    await ctx.close();
  }
  console.log('ERRORS:', errors.length, JSON.stringify(errors));
  console.log('FAILED:', failed.length, JSON.stringify(failed));
} finally {
  await browser.close();
  server.close();
}
