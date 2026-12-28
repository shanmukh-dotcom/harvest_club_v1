import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const viewports = [
  { w: 1536, h: 1024, snapName: 'fluid-1536x1024.png' },
  { w: 1920, h: 970, snapName: 'fluid-1920x970.png' },
  { w: 2560, h: 1300, snapName: 'fluid-2560x1300.png' },
  { w: 1440, h: 780, snapName: 'fluid-1440x780.png' },
  { w: 1366, h: 650, snapName: 'fluid-1366x650.png' },
  { w: 1280, h: 620, snapName: 'fluid-1280x620.png' },
  { w: 1200, h: 900, snapName: 'fluid-1200x900.png' },
];

const results = [];

try {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/index.html?snap=1`, { waitUntil: 'networkidle' });

    await page.evaluate(async () => {
      if (document.fonts) await document.fonts.ready;
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })));
    });

    await page.waitForTimeout(100);

    const evalData = await page.evaluate(() => {
      const stage = document.querySelector('.stage');
      const stageRect = stage.getBoundingClientRect();
      const docEl = document.documentElement;

      const k = parseFloat(getComputedStyle(docEl).getPropertyValue('--k') || '1');
      const designW = parseFloat(getComputedStyle(docEl).getPropertyValue('--W') || '1536');
      const designH = parseFloat(getComputedStyle(docEl).getPropertyValue('--H') || '1024');

      // Scrollbar check
      const noScrollH = docEl.scrollWidth <= window.innerWidth;
      const noScrollV = docEl.scrollHeight <= window.innerHeight;

      // Stage covers viewport check (within 1px tolerance)
      const coversViewport = (
        Math.abs(stageRect.left) <= 1 &&
        Math.abs(stageRect.top) <= 1 &&
        Math.abs(stageRect.width - window.innerWidth) <= 1.5 &&
        Math.abs(stageRect.height - window.innerHeight) <= 1.5
      );

      // Elements bounding boxes check
      const trackedRefs = [
        'navbar', 'nav-logo-presidency', 'nav-links', 'nav-btn-join', 'nav-hamburger',
        'rail-label', 'hero-wordmark', 'hero-paragraph', 'hero-btn-explore', 'hero-btn-watch', 'hero-robot',
        'stat-strip', 'why-join-card', 'benefit-card-1', 'benefit-card-2', 'benefit-card-3', 'benefit-card-4', 'events-panel'
      ];

      const rects = {};
      trackedRefs.forEach(ref => {
        const el = document.querySelector(`[data-ref="${ref}"]`);
        if (el) {
          rects[ref] = el.getBoundingClientRect();
        }
      });

      // Clipping check: are elements inside stage/viewport?
      let clipped = [];
      for (const [ref, r] of Object.entries(rects)) {
        if (r.left < -2 || r.top < -2 || r.right > window.innerWidth + 2 || r.bottom > window.innerHeight + 2) {
          clipped.push(`${ref} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}] vs [${window.innerWidth},${window.innerHeight}]`);
        }
      }

      // Overlap checks: check key pairs that must never intersect
      const nonOverlapPairs = [
        ['hero-paragraph', 'stat-strip'],
        ['hero-buttons', 'stat-strip'],
        ['hero-wordmark', 'hero-robot'],
        ['hero-paragraph', 'hero-robot'],
        ['why-join-card', 'benefit-card-1'],
        ['benefit-card-1', 'benefit-card-2'],
        ['benefit-card-2', 'benefit-card-3'],
        ['benefit-card-3', 'benefit-card-4'],
        ['benefit-card-4', 'events-panel'],
        ['stat-strip', 'why-join-card'],
        ['stat-strip', 'benefit-card-1'],
        ['stat-strip', 'events-panel']
      ];

      function intersects(r1, r2) {
        return !(r2.left >= r1.right - 1 ||
                 r2.right <= r1.left + 1 ||
                 r2.top >= r1.bottom - 1 ||
                 r2.bottom <= r1.top + 1);
      }

      let overlaps = [];
      for (const [a, b] of nonOverlapPairs) {
        if (rects[a] && rects[b]) {
          if (intersects(rects[a], rects[b])) {
            overlaps.push(`${a} overlaps ${b}`);
          }
        }
      }

      // Minimum text size calculation
      // Smallest font size is 8.5px (.home-events__date-month) and 9.5px (.stat-strip__label)
      const minFontDesign = 8.5;
      const minFontRendered = Math.round(minFontDesign * k * 100) / 100;

      return {
        k,
        designW,
        designH,
        scrollWidth: docEl.scrollWidth,
        scrollHeight: docEl.scrollHeight,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        stageRect: {
          left: Math.round(stageRect.left * 10) / 10,
          top: Math.round(stageRect.top * 10) / 10,
          w: Math.round(stageRect.width * 10) / 10,
          h: Math.round(stageRect.height * 10) / 10
        },
        noScroll: noScrollH && noScrollV,
        coversViewport,
        clipped,
        overlaps,
        minFontRendered
      };
    });

    // Save screenshot
    const snapPath = path.join(rootDir, 'out', vp.snapName);
    await page.screenshot({ path: snapPath });

    results.push({
      viewport: `${vp.w}x${vp.h}`,
      ...evalData,
      snapPath
    });

    await context.close();
  }

  await browser.close();
} finally {
  server.close();
}

console.log(JSON.stringify(results, null, 2));
