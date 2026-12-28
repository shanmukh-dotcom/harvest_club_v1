// tools/make-mobile-webp.mjs — Generate smaller WebP variants via Chromium canvas (zero extra deps)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'assets', 'webp');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Targets for Home page (later pages can append their hero/card assets)
const JOBS = [
  // Home
  { src: 'assets/hero-robot@2x.png', out: 'hero-robot-640.webp', maxW: 640, q: 0.86, bg: null },
  { src: 'assets/hero-robot@2x.png', out: 'hero-robot-960.webp', maxW: 960, q: 0.86, bg: null },
  { src: 'assets/wordmark@2x.png', out: 'wordmark-640.webp', maxW: 640, q: 0.90, bg: null },
  { src: 'assets/wordmark@2x.png', out: 'wordmark-960.webp', maxW: 960, q: 0.90, bg: null },
  // About
  { src: 'assets/about-hero-clean.png', out: 'about-hero-640.webp', maxW: 640, q: 0.84, bg: null },
  { src: 'assets/about-hero-clean.png', out: 'about-hero-960.webp', maxW: 960, q: 0.85, bg: null },
  { src: 'assets/about-quote.png', out: 'about-quote-640.webp', maxW: 640, q: 0.84, bg: null },
];

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/__blank') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><body></body></html>');
    return;
  }
  const filePath = path.join(ROOT, urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/__blank`);

  for (const job of JOBS) {
    const res = await page.evaluate(async ({ url, maxW, q, bg }) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, maxW / img.naturalWidth);
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      return {
        dataUrl: canvas.toDataURL('image/webp', q),
        srcW: img.naturalWidth,
        srcH: img.naturalHeight,
        w,
        h,
      };
    }, { url: `http://127.0.0.1:${port}/${job.src}`, maxW: job.maxW, q: job.q, bg: job.bg });

    const buf = Buffer.from(res.dataUrl.split(',')[1], 'base64');
    const outPath = path.join(OUT_DIR, job.out);
    fs.writeFileSync(outPath, buf);
    const srcKB = (fs.statSync(path.join(ROOT, job.src)).size / 1024).toFixed(1);
    const outKB = (buf.length / 1024).toFixed(1);
    console.log(`${job.out}: ${res.srcW}x${res.srcH} -> ${res.w}x${res.h} | ${srcKB}KB -> ${outKB}KB`);
  }
} finally {
  await browser.close();
  server.close();
}
