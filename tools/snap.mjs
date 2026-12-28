import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Parse CLI args: node tools/snap.mjs <page> [--w 1536] [--h 1024] [--dpr 1]
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node tools/snap.mjs <page> [--w 1536 --h 1024 --dpr 1]');
  process.exit(1);
}

const pageName = args[0].replace(/\.html$/, '');
let width = 1536;
let height = 1024;
let dpr = 1;
let isRef = false;
let customOut = null;

for (let i = 1; i < args.length; i++) {
  if (args[i] === '--w' && args[i + 1]) width = parseInt(args[++i], 10);
  if (args[i] === '--h' && args[i + 1]) height = parseInt(args[++i], 10);
  if (args[i] === '--dpr' && args[i + 1]) dpr = parseFloat(args[++i]);
  if (args[i] === '--ref') isRef = true;
  if (args[i] === '--out' && args[i + 1]) customOut = args[++i];
}

// Static file server to avoid file:// protocol issues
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
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

try {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
  });

  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
  });

  const page = await context.newPage();
  const targetUrl = `http://127.0.0.1:${port}/${pageName}.html?snap=1${isRef ? '&ref=1' : ''}`;
  await page.goto(targetUrl, { waitUntil: 'networkidle' });

  // Wait for document.fonts.ready
  await page.evaluate(async () => {
    if (document.fonts) {
      await document.fonts.ready;
    }
    // Wait for all images to decode
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((res) => {
          img.onload = res;
          img.onerror = res;
        });
      })
    );
  });

  // Small delay for rendering engine to settle
  await page.waitForTimeout(100);

  // Check scroll metrics
  const metrics = await page.evaluate(() => {
    const el = document.documentElement;
    return {
      scrollWidth: el.scrollWidth,
      scrollHeight: el.scrollHeight,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      hasHScroll: el.scrollWidth > window.innerWidth,
      hasVScroll: el.scrollHeight > window.innerHeight,
    };
  });

  console.log(`Viewport: ${width}x${height} (DPR: ${dpr})`);
  console.log(`Scroll Metrics: scrollWidth=${metrics.scrollWidth}/${metrics.innerWidth}, scrollHeight=${metrics.scrollHeight}/${metrics.innerHeight}`);
  console.log(`Scroll Status: ${(!metrics.hasHScroll && !metrics.hasVScroll) ? 'PASS (No scroll)' : 'FAIL (Scroll detected!)'}`);

  const outDir = path.join(rootDir, 'out');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const outPath = customOut ? path.join(outDir, customOut) : path.join(outDir, `${pageName}.png`);
  await page.screenshot({ path: outPath, fullPage: false });
  console.log(`Saved screenshot to ${outPath}`);

  await browser.close();
} finally {
  server.close();
}
