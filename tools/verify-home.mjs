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

function bandError(refPng, outPng, y0, y1) {
  let diff = 0, total = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < refPng.width; x++) {
      const i = (y * refPng.width + x) * 4;
      const dr = Math.abs(refPng.data[i] - outPng.data[i]);
      const dg = Math.abs(refPng.data[i + 1] - outPng.data[i + 1]);
      const db = Math.abs(refPng.data[i + 2] - outPng.data[i + 2]);
      if (dr + dg + db > 36) diff++;
      total++;
    }
  }
  return ((diff / total) * 100).toFixed(2) + '%';
}

const server = await startServer();
const port = server.address().port;
const url = `http://127.0.0.1:${port}/index.html`;
const onlyMain = process.argv.includes('--main-only');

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
  await page.waitForTimeout(1400); // allow 1.2s load reveal + 900ms stat count-up to finish

  const shotPath = path.join(OUT, 'home-1440x960.png');
  await page.screenshot({ path: shotPath });

  // Measure element bounding boxes at 1440x960
  const boxes = await page.evaluate(() => {
    const sel = [
      '.brand-presidency-img', '.brand-presidency-tagline', '.brand-divider', '.brand-harvest-img',
      '.header-nav', '.btn-join-header', '.btn-hamburger',
      '.rail-label', '.rail-divider', '.rail-icons',
      '.hero-wordmark', '.hero-accent-line', '.hero-desc', '.btn-hero-primary', '.btn-hero-secondary', '.hero-robot-anchor',
      '.stats-band', '.why-join', '.pillars-grid', '.pillar-card', '.events-panel', '.events-dots'
    ];
    const res = {};
    for (const s of sel) {
      const el = document.querySelector(s);
      if (el) {
        const r = el.getBoundingClientRect();
        res[s] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), x2: Math.round(r.right), y2: Math.round(r.bottom) };
      }
    }
    const navItems = [...document.querySelectorAll('.nav-link')].map(el => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), x: Math.round(r.x), w: Math.round(r.width), x2: Math.round(r.right) };
    });
    const navLinks = [...document.querySelectorAll('.nav-link')];
    const navGap1440 = navLinks.length > 1 ? +(navLinks[1].getBoundingClientRect().left - navLinks[0].getBoundingClientRect().right).toFixed(1) : 0;
    const counters = [...document.querySelectorAll('[data-count]')].map(el => el.textContent.trim());
    const unrevealed = [...document.querySelectorAll('.reveal')].filter(el => parseFloat(getComputedStyle(el).opacity) < 0.99).length;
    const cardOverflows = [...document.querySelectorAll('.pillar-card')].filter(c => {
      const d = c.querySelector('.pillar-desc')?.getBoundingClientRect();
      const dots = c.querySelector('.pillar-dots')?.getBoundingClientRect();
      return d && dots && d.bottom > dots.top - 2;
    }).map(c => c.querySelector('.pillar-title')?.textContent?.trim());
    const loadedFonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family}:${f.weight}:${f.style}`);
    return { res, navItems, navGap1440, counters, unrevealed, cardOverflows, loadedFonts: [...new Set(loadedFonts)] };
  });

  console.log('Loaded fonts:', boxes.loadedFonts);
  console.log('1440x960 counters:', boxes.counters, 'unrevealed:', boxes.unrevealed, 'navGap1440:', boxes.navGap1440, 'cardOverflows:', boxes.cardOverflows);
  console.log('1440x960 boxes:', JSON.stringify(boxes.res, null, 2));
  console.log('Nav items:', boxes.navItems);

  // Compare with reference
  const refPng = PNG.sync.read(fs.readFileSync('reference/pages/home-1440x960.png'));
  const outPng = PNG.sync.read(fs.readFileSync(shotPath));
  const diffPng = new PNG({ width: refPng.width, height: refPng.height });
  const diffCount = pixelmatch(refPng.data, outPng.data, diffPng.data, refPng.width, refPng.height, { threshold: 0.14 });
  const diffPct = ((diffCount / (refPng.width * refPng.height)) * 100).toFixed(2);
  const { mssim } = ssim(
    { data: new Uint8ClampedArray(refPng.data), width: refPng.width, height: refPng.height },
    { data: new Uint8ClampedArray(outPng.data), width: outPng.width, height: outPng.height }
  );

  fs.writeFileSync(path.join(OUT, 'home-diff.png'), PNG.sync.write(diffPng));
  fs.writeFileSync(path.join(OUT, 'home-overlay-50.png'), PNG.sync.write(makeOverlay(refPng, outPng)));
  fs.writeFileSync(path.join(OUT, 'home-side-by-side.png'), PNG.sync.write(makeSideBySide(refPng, outPng)));

  console.log(`\nComparison @ 1440x960:`);
  console.log(`  pixelmatch diff: ${diffPct}% (${diffCount} px)`);
  console.log(`  SSIM: ${mssim.toFixed(4)}`);
  console.log(`  Band header (0..84):     ${bandError(refPng, outPng, 0, 84)}`);
  console.log(`  Band hero (84..564):     ${bandError(refPng, outPng, 84, 564)}`);
  console.log(`  Band stats (564..671):   ${bandError(refPng, outPng, 564, 671)}`);
  console.log(`  Band bottom (671..960):  ${bandError(refPng, outPng, 671, 960)}`);

  // Test requested viewports (1920x935 focus + 1536x730, 1366x650 sanity)
  if (!onlyMain) {
    const viewports = [
      [1920, 935],
      [1536, 730],
      [1366, 650],
    ];
    console.log('\nViewport matrix checks:');
    for (const [vw, vh] of viewports) {
      await page.setViewportSize({ width: vw, height: vh });
      await page.waitForTimeout(180);
      const report = await page.evaluate(() => {
        const doc = document.documentElement;
        const stage = document.getElementById('stage');
        const scale = parseFloat(document.documentElement.style.getPropertyValue('--stage-scale')) || 1;
        const stageW = parseFloat(stage.style.width) || 1440;
        const checks = [];
        const candidates = stage.querySelectorAll('header, .social-rail, .hero-wordmark, .hero-desc, .btn-hero-primary, .btn-hero-secondary, .hero-robot-anchor, .stats-band, .why-join, .pillar-card, .events-panel, .events-dots, .btn-hamburger');
        for (const el of candidates) {
          const r = el.getBoundingClientRect();
          const clipped = r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1;
          if (clipped) {
            checks.push({ cls: el.className, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
          }
        }
        const hl = document.querySelector('.hero-left-inner')?.getBoundingClientRect();
        const hr = document.querySelector('.hero-robot-anchor')?.getBoundingClientRect();
        const sb = document.querySelector('.stats-band')?.getBoundingClientRect();
        const railIcons = document.querySelector('.rail-icons')?.getBoundingClientRect();
        const brand = document.querySelector('.header-brands')?.getBoundingClientRect();
        const nav = document.querySelector('.header-nav')?.getBoundingClientRect();
        const joinBtn = document.querySelector('.btn-join-header')?.getBoundingClientRect();
        const navLinks = [...document.querySelectorAll('.nav-link')].map(el => el.getBoundingClientRect());
        const navGapPx = navLinks.length > 1 ? +((navLinks[1].left - navLinks[0].right) / scale).toFixed(1) : 0;
        const leftGapToNav = (nav && brand) ? +((nav.left - brand.right) / scale).toFixed(1) : 0;
        const rightGapFromNav = (nav && joinBtn) ? +((joinBtn.left - nav.right) / scale).toFixed(1) : 0;
        const robotLeftPct = hr ? +((hr.left / scale) / stageW * 100).toFixed(1) : 0;
        const robotRightSpace = hr ? +(stageW - (hr.right / scale)).toFixed(1) : 0;
        const robotOverlapUnderStats = (hr && sb) ? +((hr.bottom - sb.top) / scale).toFixed(1) : 0;
        const heroBottomGap = (hl && sb) ? +((sb.top - hl.bottom) / scale).toFixed(1) : 0;
        const railToStatsBottom = (railIcons && sb) ? +((sb.bottom - railIcons.bottom) / scale).toFixed(1) : 0;
        const btnRobotOverlap = (hl && hr) ? (hl.right > hr.left + 8 && hl.bottom > hr.top) : false;
        const lastCard = document.querySelectorAll('.pillar-card')[3]?.getBoundingClientRect();
        const ev = document.querySelector('.events-panel')?.getBoundingClientRect();
        const cardEvOverlap = (lastCard && ev) ? (lastCard.right > ev.left + 1) : false;
        const tagline = document.querySelector('.brand-presidency-tagline')?.getBoundingClientRect();
        const railLabel = document.querySelector('.rail-label')?.getBoundingClientRect();
        const tagRailOverlap = (tagline && railLabel) ? (tagline.bottom > railLabel.top - 2) : false;
        const navBrandOverlap = (brand && nav) ? (brand.right > nav.left + 1) : false;
        const navJoinOverlap = (nav && joinBtn) ? (nav.right > joinBtn.left + 1) : false;
        const cardOverflows = [];
        for (const c of document.querySelectorAll('.pillar-card')) {
          const desc = c.querySelector('.pillar-desc')?.getBoundingClientRect();
          const dots = c.querySelector('.pillar-dots')?.getBoundingClientRect();
          if (desc && dots && desc.bottom > dots.top - 2) {
            cardOverflows.push(c.querySelector('.pillar-title')?.textContent?.trim());
          }
        }
        let minFont = Infinity;
        let minFontEl = '';
        const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const txt = walker.currentNode.nodeValue?.trim();
          if (!txt) continue;
          const el = walker.currentNode.parentElement;
          if (!el || el.closest('.overlay-backdrop, .drawer-backdrop')) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < minFont) { minFont = fs; minFontEl = `${el.className}:${txt.slice(0,20)}`; }
        }
        const statOverflows = [];
        for (const si of document.querySelectorAll('.stat-item')) {
          const r = si.getBoundingClientRect();
          const cp = si.querySelector('.stat-copy')?.getBoundingClientRect();
          if (cp && cp.right > r.right - 2) statOverflows.push(si.querySelector('.stat-label')?.textContent?.trim());
        }
        return {
          innerW: window.innerWidth,
          innerH: window.innerHeight,
          scrollW: doc.scrollWidth,
          scrollH: doc.scrollHeight,
          stageW: Math.round(stageW),
          robotLeftPct,
          robotRightSpace,
          robotOverlapUnderStats,
          heroBottomGap,
          railToStatsBottom,
          navGapPx,
          leftGapToNav,
          rightGapFromNav,
          minFont,
          minFontEl,
          clippedCount: checks.length,
          clipped: checks,
          btnRobotOverlap,
          cardEvOverlap,
          tagRailOverlap,
          navBrandOverlap,
          navJoinOverlap,
          cardOverflows,
          statOverflows,
        };
      });
      await page.screenshot({ path: path.join(OUT, `home-${vw}x${vh}.png`) });
      console.log(`  ${vw}x${vh}:`, JSON.stringify(report));
    }
  }

  console.log('\nConsole errors:', consoleErrors.length, consoleErrors);
  console.log('Failed requests:', failedRequests.length, failedRequests);
} finally {
  await browser.close();
  server.close();
}
