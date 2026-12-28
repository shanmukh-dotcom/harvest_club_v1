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
const url = `http://127.0.0.1:${port}/people.html`;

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

  const shotPath = path.join(OUT, 'people-1440x960.png');
  await page.screenshot({ path: shotPath });

  const refPng = PNG.sync.read(fs.readFileSync('reference/pages/people-v2-1440x960.png'));
  const outPng = PNG.sync.read(fs.readFileSync(shotPath));
  const diffPng = new PNG({ width: refPng.width, height: refPng.height });
  const diffCount = pixelmatch(refPng.data, outPng.data, diffPng.data, refPng.width, refPng.height, { threshold: 0.14 });
  const diffPct = ((diffCount / (refPng.width * refPng.height)) * 100).toFixed(2);
  const { mssim } = ssim(
    { data: new Uint8ClampedArray(refPng.data), width: refPng.width, height: refPng.height },
    { data: new Uint8ClampedArray(outPng.data), width: outPng.width, height: outPng.height }
  );
  fs.writeFileSync(path.join(OUT, 'people-diff.png'), PNG.sync.write(diffPng));
  fs.writeFileSync(path.join(OUT, 'people-overlay-50.png'), PNG.sync.write(makeOverlay(refPng, outPng)));
  console.log(`People @ 1440x960: pixelmatch diff=${diffPct}%, SSIM=${mssim.toFixed(4)}`);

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
      const sels = 'header, .brand-tagline-people, .breadcrumb, .people-headline, .people-values, .core-card, .fac-card, .legacy-card, .people-stats-band, .stats-ideas-mark, .btn-hamburger';
      for (const el of stage.querySelectorAll(sels)) {
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1) {
          checks.push({ cls: el.className, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
        }
      }

      const header = document.querySelector('.site-header')?.getBoundingClientRect();
      const crumb = document.querySelector('.breadcrumb')?.getBoundingClientRect();
      const stats = document.querySelector('.people-stats-band')?.getBoundingClientRect();
      const heroCopy = document.querySelector('.people-headline')?.getBoundingClientRect();
      const heroMedia = document.querySelector('.people-hero-media')?.getBoundingClientRect();
      const headerCrumbGap = (header && crumb) ? +((crumb.top - header.bottom) / scale).toFixed(1) : 0;
      const bottomGap = stats ? +(stageH - stats.bottom / scale).toFixed(1) : 0;
      const heroTextToMediaGap = (heroCopy && heroMedia) ? +((heroMedia.left - heroCopy.right) / scale).toFixed(1) : 0;

      const coreSizes = [...document.querySelectorAll('.core-card')].map(c => { const r = c.getBoundingClientRect(); return `${Math.round(r.width/scale)}x${Math.round(r.height/scale)}`; });
      const legSizes = [...document.querySelectorAll('.legacy-card')].map(c => { const r = c.getBoundingClientRect(); return `${Math.round(r.width/scale)}x${Math.round(r.height/scale)}`; });
      const coreAllEqual = new Set(coreSizes).size === 1;
      const legAllEqual = new Set(legSizes).size === 1;
      const coreBandR = document.querySelector('.core-band')?.getBoundingClientRect();
      const coreHeadR = document.querySelector('.core-head')?.getBoundingClientRect();
      const coreCardR = document.querySelector('.core-card')?.getBoundingClientRect();
      const coreTopGap = (coreHeadR && coreCardR) ? +((coreCardR.top - coreHeadR.bottom) / scale).toFixed(1) : 0;
      const coreBotGap = (coreBandR && coreCardR) ? +((coreBandR.bottom - coreCardR.bottom) / scale).toFixed(1) : 0;
      const ideasEl = document.querySelector('.stats-ideas-mark');
      const ideasR = ideasEl?.getBoundingClientRect();
      const ideasFullyVisible = Boolean(ideasR && stats && ideasR.top >= stats.top - 1 && ideasR.bottom <= stats.bottom + 1 && ideasEl.scrollHeight <= stats.height / scale + 1);
      const heroValR = document.querySelector('.people-values')?.getBoundingClientRect();
      const heroBandR = document.querySelector('.people-hero-band')?.getBoundingClientRect();
      const heroValuesClipped = Boolean(heroValR && heroBandR && heroValR.bottom > heroBandR.bottom + 0.5);
      const heroVisImg = [...document.querySelectorAll('.people-hero-media img')].find(el => getComputedStyle(el).display !== 'none')?.getBoundingClientRect();
      const heroActualImgGap = (heroValR && heroVisImg) ? +((heroVisImg.left - heroValR.right) / scale).toFixed(1) : 0;
      const roleR = document.querySelector('.core-card:nth-child(2) .core-role')?.getBoundingClientRect();
      const liR = document.querySelector('.core-card:nth-child(2) .li-badge')?.getBoundingClientRect();
      const roleToLiGap = (roleR && liR) ? +((liR.top - roleR.bottom) / scale).toFixed(1) : 0;
      const bandsSum = ['site-header','people-hero-band','core-band','faculty-band','legacy-band','people-stats-wrap'].reduce((a, cls) => a + (document.querySelector('.' + cls)?.getBoundingClientRect().height || 0) / scale, 0);

      const nameOverflows = [...document.querySelectorAll('.core-name, .leg-name, .fac-name')].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent);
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
        clippedCount: checks.length, clipped: checks,
        minFont, minFontEl, counters, unrevealed,
        headerCrumbGap, bottomGap, bandsSum: Math.round(bandsSum), heroTextToMediaGap, heroActualImgGap, heroValuesClipped,
        coreAllEqual, coreSize: coreSizes[0], coreTopGap, coreBotGap, roleToLiGap, legAllEqual, legSize: legSizes[0],
        ideasFullyVisible,
        nameOverflows,
      };
    }, { vw, vh });
    if (vw !== 1440 || vh !== 960) {
      await page.screenshot({ path: path.join(OUT, `people-${vw}x${vh}.png`) });
    }
    console.log(`  ${vw}x${vh}:`, JSON.stringify(report));
  }

  console.log('\nConsole errors:', consoleErrors.length, consoleErrors);
  console.log('Failed requests:', failedRequests.length, failedRequests);
} finally {
  await browser.close();
  server.close();
}
