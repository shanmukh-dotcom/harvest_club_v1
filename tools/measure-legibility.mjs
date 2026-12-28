import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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

try {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const measureTexts = async (w, h, query = '') => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(`http://127.0.0.1:${port}/index.html?snap=1${query}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);

    const data = await page.evaluate(() => {
      const g = (sel) => document.querySelector(sel);
      const cs = (el) => el ? parseFloat(window.getComputedStyle(el).fontSize) : 0;

      return {
        navLink: cs(g('.navbar__link')),
        heroBtn: cs(g('.home-hero__btn-explore')),
        statLabel: cs(g('.stat-strip__label')),
        statVal: cs(g('.stat-strip__val')),
        statSub: cs(g('.stat-strip__sub')),
        statTextVal: cs(g('.stat-strip__text-val')),
        statTextSub: cs(g('.stat-strip__text-sub')),
        whyJoinPara: cs(g('.home-why-join__para')),
        whyJoinBtn: cs(g('.home-why-join__btn')),
        cardTitle: cs(g('.home-card__title')),
        cardDesc: cs(g('.home-card__desc')),
        eventsTab: cs(g('.home-events__tab')),
        eventsViewAll: cs(g('.home-events__view-all')),
        eventsDateDay: cs(g('.home-events__date-day')),
        eventsDateMonth: cs(g('.home-events__date-month')),
        eventsItemTitle: cs(g('.home-events__item-title')),
        eventsItemSub: cs(g('.home-events__item-sub')),
      };
    });

    await page.close();
    return data;
  };

  const default1920 = await measureTexts(1920, 970);
  const default1366 = await measureTexts(1366, 650);
  const ref1920 = await measureTexts(1920, 970, '&ref=1');
  const ref1366 = await measureTexts(1366, 650, '&ref=1');

  console.log('RESULTS_START');
  console.log(JSON.stringify({ default1920, default1366, ref1920, ref1366 }, null, 2));
  console.log('RESULTS_END');

  // Also take screenshots at 1536x1024 and 1920x970 (no flag)
  const outDir = path.join(rootDir, 'out');
  const p1 = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
  await p1.goto(`http://127.0.0.1:${port}/index.html?snap=1`, { waitUntil: 'networkidle' });
  await p1.waitForTimeout(200);
  await p1.screenshot({ path: path.join(outDir, 'legibility-1536x1024.png') });
  await p1.close();

  const p2 = await browser.newPage({ viewport: { width: 1920, height: 970 } });
  await p2.goto(`http://127.0.0.1:${port}/index.html?snap=1`, { waitUntil: 'networkidle' });
  await p2.waitForTimeout(200);
  await p2.screenshot({ path: path.join(outDir, 'legibility-1920x970.png') });
  await p2.close();

  await browser.close();
} finally {
  server.close();
}
