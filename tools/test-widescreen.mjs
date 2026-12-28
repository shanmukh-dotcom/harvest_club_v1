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
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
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

  // Test 1: Standard widescreen 1920x950 (typical 1080p desktop with browser chrome)
  const context = await browser.newContext({ viewport: { width: 1920, height: 950 } });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  // Measure key positions
  const metrics = await page.evaluate(() => {
    const brand = document.querySelector('.navbar__brand').getBoundingClientRect();
    const actions = document.querySelector('.navbar__actions').getBoundingClientRect();
    const rail = document.querySelector('.social-rail').getBoundingClientRect();
    const robot = document.querySelector('.home-hero__robot').getBoundingClientRect();
    const statStrip = document.querySelector('.home-stat-strip').getBoundingClientRect();
    const bottom = document.querySelector('.home-bottom').getBoundingClientRect();
    const isFullWidth = document.body.classList.contains('full-width');
    const stage = document.querySelector('.stage').getBoundingClientRect();

    return {
      windowWidth: window.innerWidth,
      windowHeight: window.innerHeight,
      isFullWidth,
      stage: { left: stage.left, width: stage.width },
      brand: { left: brand.left, width: brand.width },
      actions: { right: window.innerWidth - actions.right, width: actions.width },
      rail: { left: rail.left },
      robot: { right: window.innerWidth - robot.right, width: robot.width },
      statStrip: { left: statStrip.left, right: window.innerWidth - statStrip.right, width: statStrip.width },
      bottom: { left: bottom.left, right: window.innerWidth - bottom.right, width: bottom.width },
    };
  });

  console.log('1920x950 Widescreen Evaluation Metrics:', JSON.stringify(metrics, null, 2));

  await page.screenshot({ path: path.join(rootDir, 'out', 'widescreen-1920.png') });
  console.log('Saved out/widescreen-1920.png');

  await browser.close();
} finally {
  server.close();
}
