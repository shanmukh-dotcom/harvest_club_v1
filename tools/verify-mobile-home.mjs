// tools/verify-mobile-home.mjs — Full-page mobile & tablet QA for Home + menu + resize restoration
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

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
const url = `http://127.0.0.1:${port}/index.html`;

const VIEWPORTS = [
  { w: 360, h: 800, touch: true },
  { w: 390, h: 844, touch: true },
  { w: 412, h: 915, touch: true },
  { w: 844, h: 390, touch: true },
  { w: 768, h: 1024, touch: true },
];

const browser = await chromium.launch();
const errors = [];
const failed = [];

try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      hasTouch: vp.touch,
      isMobile: vp.w < 600,
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${vp.w}x${vp.h}: ${m.text()}`); });
    page.on('requestfailed', (r) => failed.push(`${vp.w}x${vp.h}: ${r.url()} (${r.failure()?.errorText})`));

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { await document.fonts.ready; });
    // Scroll down & back to top so IntersectionObserver reveals every band for full-page screenshot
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
      const robot = document.querySelector('.hero-robot-img');
      const wm = document.querySelector('.hero-wordmark');

      // Check smallest visible text >= 12px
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

      // Check interactive tap targets >= 44px on mobile
      const smallTaps = [];
      for (const el of stage.querySelectorAll('a, button')) {
        if (el.closest('[hidden]') || el.closest('.social-rail') || el.closest('.header-nav') || el.closest('.overlay-backdrop') || el.closest('.drawer-backdrop')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (el.classList.contains('event-row') || el.classList.contains('brand-presidency') || el.classList.contains('brand-harvest')) continue;
        if (r.height < 43.5 || r.width < 32) {
          smallTaps.push(`${el.className || el.tagName}(${Math.round(r.width)}x${Math.round(r.height)})`);
        }
      }

      // Check horizontal overflow of any visible block
      const overflows = [];
      for (const el of stage.querySelectorAll('header, section, article, aside, .stats-band, .events-panel, .pillar-card')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1.5 || r.left < -1.5) {
          overflows.push(`${el.className}(${Math.round(r.left)}..${Math.round(r.right)})`);
        }
      }

      const hiddenReveals = [...document.querySelectorAll('.m-reveal')].filter((el) => getComputedStyle(el).opacity === '0').length;

      return {
        vw: innerWidth,
        vh: innerHeight,
        scrollW: doc.scrollWidth,
        scrollH: doc.scrollHeight,
        stageInlineW: stage.style.width,
        stageInlineT: stage.style.transform,
        robotSrc: robot?.currentSrc?.split('/').pop(),
        wmSrc: wm?.currentSrc?.split('/').pop(),
        headerH: Math.round(header.getBoundingClientRect().height),
        minFont: Math.round(minFont * 10) / 10,
        minEl,
        smallTaps,
        overflows,
        hiddenReveals,
      };
    });

    console.log(`${vp.w}x${vp.h}:`, JSON.stringify(report));
    await page.screenshot({ path: path.join(OUT, `mobile-home-${vp.w}x${vp.h}.png`), fullPage: true });

    // Open mobile menu at 390x844 and capture
    if (vp.w === 390 && vp.h === 844) {
      await page.click('#menu-btn');
      await page.waitForTimeout(300);
      const menuCheck = await page.evaluate(() => {
        const m = document.getElementById('mobile-menu');
        const links = [...m.querySelectorAll('.mobile-menu-link')];
        return {
          open: m.classList.contains('is-open'),
          hidden: m.hasAttribute('hidden'),
          linkCount: links.length,
          minLinkH: Math.min(...links.map((a) => Math.round(a.getBoundingClientRect().height))),
          bodyOverflow: getComputedStyle(document.body).overflow,
        };
      });
      console.log('MENU_390:', JSON.stringify(menuCheck));
      await page.screenshot({ path: path.join(OUT, 'mobile-home-menu-390x844.png') });
      await page.click('#mobile-menu-close');
      await page.waitForTimeout(260);

      // Test widening back to 1440x960 restores desktop cleanly
      await page.setViewportSize({ width: 1440, height: 960 });
      await page.waitForTimeout(250);
      const widenCheck = await page.evaluate(() => {
        const stage = document.getElementById('stage');
        const robot = document.querySelector('.hero-robot-img');
        const wm = document.querySelector('.hero-wordmark');
        const menu = document.getElementById('mobile-menu');
        return {
          isMobileClass: document.documentElement.classList.contains('is-mobile-view'),
          stageW: stage.style.width,
          stageTransform: stage.style.transform,
          robotSrc: robot?.getAttribute('src'),
          robotHasSrcset: robot?.hasAttribute('srcset'),
          wmSrc: wm?.getAttribute('src'),
          wmHasSrcset: wm?.hasAttribute('srcset'),
          menuHidden: menu?.hasAttribute('hidden'),
          mRevealLeft: document.querySelectorAll('.m-reveal').length,
        };
      });
      console.log('WIDEN_1440:', JSON.stringify(widenCheck));
    }

    await ctx.close();
  }

  console.log('ERRORS:', errors.length, JSON.stringify(errors));
  console.log('FAILED:', failed.length, JSON.stringify(failed));
} finally {
  await browser.close();
  server.close();
}
