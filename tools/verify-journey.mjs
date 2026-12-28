import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { ssim } from 'ssim.js';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });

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

function startServer() {
  return new Promise((resolve) => {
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
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function makeOverlay(refPng, outPng) {
  const { width, height } = refPng;
  const ov = new PNG({ width, height });
  for (let i = 0; i < refPng.data.length; i += 4) {
    ov.data[i] = Math.round((refPng.data[i] + outPng.data[i]) / 2);
    ov.data[i + 1] = Math.round((refPng.data[i + 1] + outPng.data[i + 1]) / 2);
    ov.data[i + 2] = Math.round((refPng.data[i + 2] + outPng.data[i + 2]) / 2);
    ov.data[i + 3] = 255;
  }
  return ov;
}

function makeSideBySide(refPng, outPng) {
  const { width, height } = refPng;
  const sb = new PNG({ width: width * 2 + 4, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4;
      const dl = (y * sb.width + x) * 4;
      const dr = (y * sb.width + x + width + 4) * 4;
      for (let k = 0; k < 4; k++) { sb.data[dl + k] = refPng.data[si + k]; sb.data[dr + k] = outPng.data[si + k]; }
    }
    for (let gx = width; gx < width + 4; gx++) {
      const dg = (y * sb.width + gx) * 4;
      sb.data[dg] = 180; sb.data[dg + 1] = 190; sb.data[dg + 2] = 200; sb.data[dg + 3] = 255;
    }
  }
  return sb;
}

const server = await startServer();
const port = server.address().port;
const url = `http://127.0.0.1:${port}/journey.html`;

const browser = await chromium.launch();
const consoleErrors = [];
const failedRequests = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()} (${req.failure()?.errorText})`));

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1450);

  const shotPath = path.join(OUT, 'journey-1440x960.png');
  await page.screenshot({ path: shotPath });

  // Compare with reference
  const refPng = PNG.sync.read(fs.readFileSync('reference/pages/journey-1440x960.png'));
  const outPng = PNG.sync.read(fs.readFileSync(shotPath));
  const diffPng = new PNG({ width: refPng.width, height: refPng.height });
  const diffCount = pixelmatch(refPng.data, outPng.data, diffPng.data, refPng.width, refPng.height, { threshold: 0.14 });
  const diffPct = ((diffCount / (refPng.width * refPng.height)) * 100).toFixed(2);
  const { mssim } = ssim(
    { data: new Uint8ClampedArray(refPng.data), width: refPng.width, height: refPng.height },
    { data: new Uint8ClampedArray(outPng.data), width: outPng.width, height: outPng.height }
  );
  fs.writeFileSync(path.join(OUT, 'journey-diff.png'), PNG.sync.write(diffPng));
  fs.writeFileSync(path.join(OUT, 'journey-overlay-50.png'), PNG.sync.write(makeOverlay(refPng, outPng)));
  fs.writeFileSync(path.join(OUT, 'journey-side-by-side.png'), PNG.sync.write(makeSideBySide(refPng, outPng)));

  console.log(`Journey @ 1440x960: pixelmatch diff=${diffPct}%, SSIM=${mssim.toFixed(4)}`);

  const viewports = [
    [1440, 960],
    [1920, 935],
    [1366, 650],
  ];
  console.log('\nViewport checks:');
  for (const [vw, vh] of viewports) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.waitForTimeout(200);
    const report = await page.evaluate(({ vw, vh }) => {
      const doc = document.documentElement;
      const stage = document.getElementById('stage');
      const scale = parseFloat(document.documentElement.style.getPropertyValue('--stage-scale')) || 1;
      const stageW = parseFloat(stage.style.width) || 1440;
      const stageH = parseFloat(stage.style.height) || 960;

      const checks = [];
      const sels = 'header, .brand-tagline-journey, .breadcrumb, .journey-eyebrow, .journey-headline, .journey-copy, .tl-card, .numbers-panel, .milestones-panel, .ms-card, .journey-stats-band, .stats-ideas-mark, .btn-hamburger';
      for (const el of stage.querySelectorAll(sels)) {
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
          checks.push({ cls: el.className, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
        }
      }

      const header = document.querySelector('.site-header')?.getBoundingClientRect();
      const brand = document.querySelector('.header-brands')?.getBoundingClientRect();
      const tag = document.querySelector('.brand-tagline-journey')?.getBoundingClientRect();
      const nav = document.querySelector('.header-nav')?.getBoundingClientRect();
      const join = document.querySelector('.btn-join-header')?.getBoundingClientRect();
      const crumb = document.querySelector('.breadcrumb')?.getBoundingClientRect();
      const heroCopy = document.querySelector('.journey-headline')?.getBoundingClientRect();
      const heroMedia = document.querySelector('.journey-hero-media')?.getBoundingClientRect();
      const stats = document.querySelector('.journey-stats-band')?.getBoundingClientRect();
      const msPanel = document.querySelector('.milestones-panel')?.getBoundingClientRect();
      const numPanel = document.querySelector('.numbers-panel')?.getBoundingClientRect();
      const presTag = document.querySelector('.brand-presidency-tagline')?.getBoundingClientRect();
      const railLabel = document.querySelector('.rail-label')?.getBoundingClientRect();
      const ideas = document.querySelector('.stats-ideas-mark')?.getBoundingClientRect();

      const headerCrumbGap = (header && crumb) ? +((crumb.top - header.bottom) / scale).toFixed(1) : 0;
      const bottomGap = stats ? +(stageH - stats.bottom / scale).toFixed(1) : 0;
      const railLogoGap = (presTag && railLabel) ? +((railLabel.top - presTag.bottom) / scale).toFixed(1) : 0;
      const heroTextToMediaGap = (heroCopy && heroMedia) ? +((heroMedia.left - heroCopy.right) / scale).toFixed(1) : 0;

      const tagNavOverlap = (tag && nav) ? (tag.right > nav.left + 1 && tag.bottom > nav.top + 1 && tag.top < nav.bottom - 1) : false;
      const tagCrumbOverlap = (tag && crumb) ? (tag.left < crumb.right + 1 && tag.right > crumb.left - 1 && tag.bottom > crumb.top + 1 && tag.top < crumb.bottom - 1) : false;
      const navBrandOverlap = (brand && nav) ? (brand.right > nav.left + 1) : false;
      const navJoinOverlap = (nav && join) ? (nav.right > join.left + 1) : false;
      const msNumOverlap = (msPanel && numPanel) ? (msPanel.right > numPanel.left + 1) : false;

      const cardOverflows = [];
      for (const c of document.querySelectorAll('.tl-card')) {
        const d = c.querySelector('.tl-card-desc')?.getBoundingClientRect();
        const f = c.querySelector('.tl-card-foot')?.getBoundingClientRect();
        const cr = c.getBoundingClientRect();
        if ((d && f && d.bottom > f.top - 1) || (f && f.bottom > cr.bottom + 1)) {
          cardOverflows.push(c.querySelector('.tl-card-title')?.textContent?.trim());
        }
      }
      const msOverflows = [];
      for (const m of document.querySelectorAll('.ms-card')) {
        const t = m.querySelector('.ms-card-title');
        if (t && t.scrollWidth > t.clientWidth + 1) msOverflows.push(t.textContent?.trim());
      }
      const statOverflows = [];
      for (const si of document.querySelectorAll('.journey-stats-band .stat-item')) {
        const r = si.getBoundingClientRect();
        const cp = si.querySelector('.stat-copy')?.getBoundingClientRect();
        if (cp && cp.right > r.right - 1) statOverflows.push(si.querySelector('.stat-label')?.textContent?.trim());
      }

      const counters = [...document.querySelectorAll('[data-count]')].map(el => el.textContent.trim());
      const unrevealed = [...document.querySelectorAll('.reveal')].filter(el => parseFloat(getComputedStyle(el).opacity) < 0.99).length;

      let minFont = Infinity, minFontEl = '';
      const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const txt = walker.currentNode.nodeValue?.trim();
        if (!txt) continue;
        const el = walker.currentNode.parentElement;
        if (!el || el.closest('.overlay-backdrop, .drawer-backdrop')) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < minFont) { minFont = fs; minFontEl = `${el.className}:${txt.slice(0,22)}`; }
      }

      const wideImg = document.querySelector('.journey-hero-img-wide');
      const stdImg = document.querySelector('.journey-hero-img');
      const activeHeroImg = (wideImg && getComputedStyle(wideImg).display !== 'none') ? wideImg : stdImg;
      const heroImgR = activeHeroImg?.getBoundingClientRect();

      return {
        vw, vh, scrollW: doc.scrollWidth, scrollH: doc.scrollHeight, stageW: Math.round(stageW),
        inlineTagline: document.querySelector('.site-header--tagline')?.classList.contains('is-inline-tagline'),
        clippedCount: checks.length, clipped: checks,
        minFont, minFontEl,
        counters, unrevealed,
        headerCrumbGap, bottomGap, railLogoGap, heroTextToMediaGap,
        heroImgNatural: activeHeroImg ? [activeHeroImg.naturalWidth, activeHeroImg.naturalHeight] : null,
        heroImgFillRight: (heroImgR && heroMedia) ? +(heroMedia.right - heroImgR.right).toFixed(1) : 0,
        ideasInStats: (ideas && stats) ? (ideas.right <= stats.right + 1 && ideas.bottom <= stats.bottom + 1) : false,
        tagNavOverlap, tagCrumbOverlap, navBrandOverlap, navJoinOverlap, msNumOverlap,
        cardOverflows, msOverflows, statOverflows,
      };
    }, { vw, vh });
    if (vw !== 1440 || vh !== 960) {
      await page.screenshot({ path: path.join(OUT, `journey-${vw}x${vh}.png`) });
    }
    console.log(`  ${vw}x${vh}:`, JSON.stringify(report));
  }

  console.log('\nConsole errors:', consoleErrors.length, consoleErrors);
  console.log('Failed requests:', failedRequests.length, failedRequests);
} finally {
  await browser.close();
  server.close();
}
