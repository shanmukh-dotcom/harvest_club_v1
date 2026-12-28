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

const server = await startServer();
const port = server.address().port;
const url = `http://127.0.0.1:${port}/events.html`;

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

  const shotPath = path.join(OUT, 'events-1440x960.png');
  await page.screenshot({ path: shotPath });

  const refPng = PNG.sync.read(fs.readFileSync('reference/pages/events-1440x960.png'));
  const outPng = PNG.sync.read(fs.readFileSync(shotPath));
  const diffPng = new PNG({ width: refPng.width, height: refPng.height });
  const diffCount = pixelmatch(refPng.data, outPng.data, diffPng.data, refPng.width, refPng.height, { threshold: 0.14 });
  const diffPct = ((diffCount / (refPng.width * refPng.height)) * 100).toFixed(2);
  const { mssim } = ssim(
    { data: new Uint8ClampedArray(refPng.data), width: refPng.width, height: refPng.height },
    { data: new Uint8ClampedArray(outPng.data), width: outPng.width, height: outPng.height }
  );
  fs.writeFileSync(path.join(OUT, 'events-diff.png'), PNG.sync.write(diffPng));
  fs.writeFileSync(path.join(OUT, 'events-overlay-50.png'), PNG.sync.write(makeOverlay(refPng, outPng)));
  console.log(`Events @ 1440x960: pixelmatch diff=${diffPct}%, SSIM=${mssim.toFixed(4)}`);

  // Test every single filter tab + search box (must not change page height!)
  const baseStageH = await page.evaluate(() => document.getElementById('stage').getBoundingClientRect().height);
  const tabResults = [];
  const filters = ['all', 'workshops', 'hackathons', 'seminars', 'industry-connect', 'competitions', 'community-initiatives'];
  for (const f of filters) {
    await page.click(`.ev-tab[data-filter="${f}"]`);
    const r = await page.evaluate(() => ({
      up: [...document.querySelectorAll('.upcoming-row')].filter(el => !el.hidden).length,
      upEmpty: !document.getElementById('upcoming-empty').hidden,
      past: [...document.querySelectorAll('.past-card')].filter(el => !el.hidden).length,
      pastEmpty: !document.getElementById('past-empty').hidden,
      h: Math.round(document.getElementById('stage').getBoundingClientRect().height),
    }));
    tabResults.push({ f, ...r, sameHeight: Math.abs(r.h - baseStageH) <= 1 });
  }
  // Test search returning zero matches
  await page.click('.ev-tab[data-filter="all"]');
  await page.fill('#events-search', 'xyznonexistent');
  const emptySearch = await page.evaluate(() => ({
    upEmpty: !document.getElementById('upcoming-empty').hidden,
    pastEmpty: !document.getElementById('past-empty').hidden,
    h: Math.round(document.getElementById('stage').getBoundingClientRect().height),
  }));
  await page.fill('#events-search', '');
  await page.mouse.move(10, 10);
  await page.waitForTimeout(220);
  console.log('\nTab checks:', JSON.stringify(tabResults));
  console.log('Empty search check:', JSON.stringify(emptySearch));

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
      const sels = 'header, .brand-tagline-events, .breadcrumb, .events-headline, .events-toolbar, .ev-tab, .ev-search-wrap, .featured-panel, .upcoming-panel, .past-panel, .next-panel, .events-stats-band, .stats-ideas-mark, .btn-hamburger';
      for (const el of stage.querySelectorAll(sels)) {
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
          checks.push({ cls: el.className, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
        }
      }

      const header = document.querySelector('.site-header')?.getBoundingClientRect();
      const crumb = document.querySelector('.breadcrumb')?.getBoundingClientRect();
      const stats = document.querySelector('.events-stats-band')?.getBoundingClientRect();
      const heroCopy = document.querySelector('.events-headline')?.getBoundingClientRect();
      const heroMedia = document.querySelector('.events-hero-media')?.getBoundingClientRect();
      const tabsRow = [...document.querySelectorAll('.ev-tab')].map(t => Math.round(t.getBoundingClientRect().top));
      const searchR = document.querySelector('.ev-search-wrap')?.getBoundingClientRect();
      const lastTabR = [...document.querySelectorAll('.ev-tab')].at(-1)?.getBoundingClientRect();
      const oneRowTabs = new Set(tabsRow).size === 1 && (!searchR || !lastTabR || lastTabR.right < searchR.left - 2);

      const headerCrumbGap = (header && crumb) ? +((crumb.top - header.bottom) / scale).toFixed(1) : 0;
      const bottomGap = stats ? +(stageH - stats.bottom / scale).toFixed(1) : 0;
      const heroTextToMediaGap = (heroCopy && heroMedia) ? +((heroMedia.left - heroCopy.right) / scale).toFixed(1) : 0;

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

      const wideImg = document.querySelector('.events-hero-img-wide');
      const stdImg = document.querySelector('.events-hero-img');
      const activeHero = (wideImg && getComputedStyle(wideImg).display !== 'none') ? wideImg : stdImg;
      const heroImgR = activeHero?.getBoundingClientRect();

      const botR = document.querySelector('.events-bot-grid')?.getBoundingClientRect();
      const botToStatsGap = (botR && stats) ? +((stats.top - botR.bottom) / scale).toFixed(1) : 0;
      const pastTitleOverflows = [...document.querySelectorAll('.past-title')].filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.textContent);
      return {
        vw, vh, scrollW: doc.scrollWidth, scrollH: doc.scrollHeight, stageW: Math.round(stageW),
        inlineTagline: document.querySelector('.site-header--tagline')?.classList.contains('is-inline-tagline'),
        oneRowTabs, clippedCount: checks.length, clipped: checks,
        minFont, minFontEl, counters, unrevealed,
        headerCrumbGap, bottomGap, botToStatsGap, heroTextToMediaGap,
        heroImgFillRight: (heroImgR && heroMedia) ? +(heroMedia.right - heroImgR.right).toFixed(1) : 0,
        pastTitleOverflows,
        textCheck: {
          hasWorkshod: document.body.innerText.includes('WORKSHOD'),
          hasWorkshop: document.body.innerText.includes('Workshop'),
          hasIndustryVisit: document.body.innerText.includes('Industry Visit'),
        }
      };
    }, { vw, vh });
    if (vw !== 1440 || vh !== 960) {
      await page.screenshot({ path: path.join(OUT, `events-${vw}x${vh}.png`) });
    }
    console.log(`  ${vw}x${vh}:`, JSON.stringify(report));
  }

  console.log('\nConsole errors:', consoleErrors.length, consoleErrors);
  console.log('Failed requests:', failedRequests.length, failedRequests);
} finally {
  await browser.close();
  server.close();
}
