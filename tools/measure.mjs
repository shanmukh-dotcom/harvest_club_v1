import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node tools/measure.mjs <page>');
  process.exit(1);
}

const pageName = args[0].replace(/\.html$/, '');
const isRef = args.includes('--ref');
const actualFile = pageName === 'home' ? 'index' : pageName;

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

try {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1536, height: 1024 },
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/${actualFile}.html?snap=1${isRef ? '&ref=1' : ''}`, { waitUntil: 'networkidle' });

  await page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready;
  });

  const measured = await page.evaluate(() => {
    const stage = document.querySelector('.stage');
    if (!stage) return { error: 'No .stage element found' };

    const stageRect = stage.getBoundingClientRect();
    const scale = stageRect.width / 1536;

    const results = {};
    const elements = document.querySelectorAll('[data-ref]');

    elements.forEach((el) => {
      const refId = el.getAttribute('data-ref');
      const rect = el.getBoundingClientRect();
      results[refId] = {
        x: Math.round(((rect.left - stageRect.left) / scale) * 10) / 10,
        y: Math.round(((rect.top - stageRect.top) / scale) * 10) / 10,
        w: Math.round((rect.width / scale) * 10) / 10,
        h: Math.round((rect.height / scale) * 10) / 10,
      };
    });

    return results;
  });

  console.log(JSON.stringify(measured, null, 2));

  const outMeasurePath = path.join(rootDir, 'out', `${pageName}.measure.json`);
  fs.writeFileSync(outMeasurePath, JSON.stringify(measured, null, 2));
  console.log(`Saved measurements to ${outMeasurePath}`);

  await browser.close();
} finally {
  server.close();
}
