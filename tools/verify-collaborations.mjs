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
const url = `http://127.0.0.1:${port}/collaborations.html`;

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

  const shotPath = path.join(OUT, 'collaborations-1440x960.png');
  await page.screenshot({ path: shotPath });

  const refPng = PNG.sync.read(fs.readFileSync('reference/pages/collaborations-1440x960.png'));
  const outPng = PNG.sync.read(fs.readFileSync(shotPath));
  const diffPng = new PNG({ width: refPng.width, height: refPng.height });
  const diffCount = pixelmatch(refPng.data, outPng.data, diffPng.data, refPng.width, refPng.height, { threshold: 0.14 });
  const diffPct = ((diffCount / (refPng.width * refPng.height)) * 100).toFixed(2);
  const { mssim } = ssim(
    { data: new Uint8ClampedArray(refPng.data), width: refPng.width, height: refPng.height },
    { data: new Uint8ClampedArray(outPng.data), width: outPng.width, height: outPng.height }
  );
  fs.writeFileSync(path.join(OUT, 'collaborations-diff.png'), PNG.sync.write(diffPng));
  fs.writeFileSync(path.join(OUT, 'collaborations-overlay-50.png'), PNG.sync.write(makeOverlay(refPng, outPng)));
  console.log(`Collaborations @ 1440x960: pixelmatch diff=${diffPct}%, SSIM=${mssim.toFixed(4)}`);

  // Test all 7 filter tabs without changing grid height
  const baseGridH = await page.evaluate(() => Math.round(document.getElementById('partners-grid').getBoundingClientRect().height));
  const tabResults = {};
  for (const cat of ['all', 'industry', 'academia', 'startups', 'ngos', 'government', 'community']) {
    await page.click(`.p-tab[data-cat="${cat}"]`);
    tabResults[cat] = await page.evaluate(() => ({
      count: [...document.querySelectorAll('.partner-card')].filter(c => !c.hidden).length,
      gridH: Math.round(document.getElementById('partners-grid').getBoundingClientRect().height),
    }));
  }
  await page.click('.p-tab[data-cat="all"]');
  await page.mouse.move(10, 10);
  await page.waitForTimeout(180);
  console.log('Tabs check (baseGridH=' + baseGridH + '):', JSON.stringify(tabResults));

  const viewports = [
    [1440, 960],
    [1920, 925],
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
      const sels = 'header, .brand-tagline-collab, .breadcrumb, .collab-headline, .partner-card, .why-panel, .partner-banner, .c-quote-card, .interested-card, .collab-stats-band, .stats-ideas-mark, .btn-hamburger';
      for (const el of stage.querySelectorAll(sels)) {
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
          checks.push({ cls: el.className, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
        }
      }

      const header = document.querySelector('.site-header')?.getBoundingClientRect();
      const presTag = document.querySelector('.brand-presidency-tagline')?.getBoundingClientRect();
      const crumb = document.querySelector('.breadcrumb')?.getBoundingClientRect();
      const stats = document.querySelector('.collab-stats-band')?.getBoundingClientRect();
      const heroCopy = document.querySelector('.collab-copy')?.getBoundingClientRect();
      const heroMedia = document.querySelector('.collab-hero-media')?.getBoundingClientRect();
      const headerCrumbGap = (header && crumb) ? +((crumb.top - header.bottom) / scale).toFixed(1) : 0;
      const logoToCrumbGap = (presTag && crumb) ? +((crumb.top - presTag.bottom) / scale).toFixed(1) : 0;
      const bottomGap = stats ? +(stageH - stats.bottom / scale).toFixed(1) : 0;
      const heroTextToMediaGap = (heroCopy && heroMedia) ? +((heroMedia.left - heroCopy.right) / scale).toFixed(1) : 0;

      const cardSizes = [...document.querySelectorAll('.partner-card')].map(c => { const r = c.getBoundingClientRect(); return `${Math.round(r.width/scale)}x${Math.round(r.height/scale)}`; });
      const cardsAllEqual = new Set(cardSizes).size === 1;
      const partnerOverflows = [...document.querySelectorAll('.partner-card')].filter(c => c.scrollHeight > c.clientHeight + 2).length;
      const pGridR = document.getElementById('partners-grid')?.getBoundingClientRect();
      const botRowR = document.querySelector('.collab-bottom')?.getBoundingClientRect();
      const partnersToBottomGap = (pGridR && botRowR) ? +((botRowR.top - pGridR.bottom) / scale).toFixed(1) : 0;
      const pillOverlaps = [...document.querySelectorAll('.partner-pill')].filter(p => botRowR && p.getBoundingClientRect().bottom > botRowR.top + 0.5).length;
      const tabTops = [...document.querySelectorAll('.p-tab')].map(t => Math.round(t.getBoundingClientRect().top));
      const oneRowTabs = new Set(tabTops).size === 1;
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

      return {
        vw, vh, scrollW: doc.scrollWidth, scrollH: doc.scrollHeight, stageW: Math.round(stageW),
        inlineTagline: document.querySelector('.site-header--tagline')?.classList.contains('is-inline-tagline'),
        oneRowTabs, cardsAllEqual, cardSize: cardSizes[0], partnerOverflows, partnersToBottomGap, pillOverlaps,
        clippedCount: checks.length, clipped: checks,
        minFont, minFontEl, counters, unrevealed,
        headerCrumbGap, logoToCrumbGap, bottomGap, heroTextToMediaGap,
      };
    }, { vw, vh });
    if (vw !== 1440 || vh !== 960) {
      await page.screenshot({ path: path.join(OUT, `collaborations-${vw}x${vh}.png`) });
    }
    console.log(`  ${vw}x${vh}:`, JSON.stringify(report));
  }

  console.log('\nConsole errors:', consoleErrors.length, consoleErrors);
  console.log('Failed requests:', failedRequests.length, failedRequests);
} finally {
  await browser.close();
  server.close();
}
