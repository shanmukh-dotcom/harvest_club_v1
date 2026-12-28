// tools/desktop-baseline.mjs — Save & pixel-by-pixel compare desktop baselines (reducedMotion: reduce)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const MODE = process.argv.includes('--compare') ? 'compare' : 'save';
const ROOT = process.cwd();
const BASE_DIR = path.join(ROOT, 'out', 'desktop-baseline');
const CURR_DIR = path.join(ROOT, 'out', 'desktop-current');
fs.mkdirSync(BASE_DIR, { recursive: true });
if (MODE === 'compare') fs.mkdirSync(CURR_DIR, { recursive: true });

const ALL_PAGES = [
  'index.html',
  'about.html',
  'journey.html',
  'events.html',
  'people.html',
  'gallery.html',
  'collaborations.html',
  'contact.html',
];

const onlyArg = process.argv.find((a) => a.startsWith('--pages='));
const PAGES = onlyArg ? onlyArg.slice(8).split(',').map((s) => s.trim()) : ALL_PAGES;

const VIEWPORTS = [
  [1440, 960],
  [1920, 925],
  [1366, 650],
];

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

const browser = await chromium.launch();
let totalDiffPixels = 0;

try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();

  for (const file of PAGES) {
    const slug = file.replace('.html', '');
    for (const [vw, vh] of VIEWPORTS) {
      await page.setViewportSize({ width: vw, height: vh });
      await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'networkidle' });
      await page.evaluate(async () => { await document.fonts.ready; });
      await page.waitForTimeout(220);

      const name = `${slug}-${vw}x${vh}.png`;
      if (MODE === 'save') {
        await page.screenshot({ path: path.join(BASE_DIR, name), animations: 'disabled' });
        console.log(`SAVED ${name}`);
      } else {
        const currPath = path.join(CURR_DIR, name);
        const basePath = path.join(BASE_DIR, name);
        await page.screenshot({ path: currPath, animations: 'disabled' });
        const basePng = PNG.sync.read(fs.readFileSync(basePath));
        const currPng = PNG.sync.read(fs.readFileSync(currPath));
        const diffPng = new PNG({ width: basePng.width, height: basePng.height });
        const exactDiff = pixelmatch(basePng.data, currPng.data, diffPng.data, basePng.width, basePng.height, { threshold: 0 });
        const visualDiff = pixelmatch(basePng.data, currPng.data, diffPng.data, basePng.width, basePng.height, { threshold: 0.05 });
        totalDiffPixels += visualDiff;
        if (visualDiff > 0) {
          fs.writeFileSync(path.join(CURR_DIR, `diff-${name}`), PNG.sync.write(diffPng));
        }
        console.log(`${visualDiff === 0 ? 'PASS' : 'DIFF'} ${name}: visual=${visualDiff}px (raw=${exactDiff}px)`);
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (MODE === 'compare') {
  console.log(`TOTAL DIFF PIXELS: ${totalDiffPixels}`);
  if (totalDiffPixels > 0) process.exit(1);
}
