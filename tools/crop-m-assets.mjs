// tools/crop-m-assets.mjs — Exact pixel-box asset cropper for /m/ phone site (zero external deps)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'm', 'assets');
fs.mkdirSync(OUT, { recursive: true });

// Exact boxes given as (left, top, right, bottom)
const CROPS = [
  // Home + Story
  { src: 'reference/pages/about-1440x960.png', out: 'home-rover.webp', box: [915, 190, 1272, 492], type: 'image/webp', q: 0.88 },
  { src: 'reference/pages/about-1440x960.png', out: 'story-hero.webp', box: [915, 160, 1272, 492], type: 'image/webp', q: 0.88 },
  // Events
  { src: 'reference/pages/events-1440x960.png', out: 'home-workshop.webp', box: [215, 510, 444, 621], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/events-1440x960.png', out: 'events-hero.webp', box: [655, 135, 1075, 343], type: 'image/webp', q: 0.88 },
  // Gallery moments on Events page
  { src: 'reference/pages/gallery-1440x960.png', out: 'ev-inaugural.webp', box: [85, 383, 355, 540], type: 'image/webp', q: 0.88 },
  { src: 'reference/pages/gallery-1440x960.png', out: 'ev-workshop.webp', box: [363, 383, 601, 532], type: 'image/webp', q: 0.88 },
  { src: 'reference/pages/gallery-1440x960.png', out: 'ev-visit.webp', box: [335, 604, 589, 745], type: 'image/webp', q: 0.88 },
  { src: 'reference/pages/gallery-1440x960.png', out: 'ev-competitions.webp', box: [855, 604, 1086, 745], type: 'image/webp', q: 0.88 },
  // People hero + portraits
  { src: 'reference/pages/people-v2-1440x960.png', out: 'people-hero.webp', box: [720, 140, 1215, 337], type: 'image/webp', q: 0.88 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'team-rohan.webp', box: [289, 399, 396, 475], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'team-ananya.webp', box: [433, 399, 540, 475], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'team-karthik.webp', box: [578, 399, 685, 475], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'team-sneha.webp', box: [723, 399, 830, 475], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'team-aditya.webp', box: [877, 399, 984, 475], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'team-muskan.webp', box: [1026, 399, 1133, 475], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'faculty-narayanan.webp', box: [371, 581, 471, 676], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'faculty-kavitha.webp', box: [634, 581, 735, 676], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'pres-arjun.webp', box: [404, 731, 470, 797], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'pres-ishita.webp', box: [595, 731, 661, 797], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'pres-vikram.webp', box: [787, 731, 853, 797], type: 'image/webp', q: 0.90 },
  { src: 'reference/pages/people-v2-1440x960.png', out: 'pres-nandini.webp', box: [979, 731, 1045, 797], type: 'image/webp', q: 0.90 },
  // Connect hero + map (partner-1..8 copied cleanly from spotless assets/partner-*.png)
  { src: 'reference/pages/collaborations-1440x960.png', out: 'connect-hero.webp', box: [720, 100, 1150, 333], type: 'image/webp', q: 0.88 },
  { src: 'reference/pages/contact-1440x960.png', out: 'connect-map.webp', box: [45, 637, 498, 813], type: 'image/webp', q: 0.90 },
];

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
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

  // Copy logos + full banner + spotless border-free partner logos + optimize robot-cutout.png
  fs.copyFileSync(path.join(ROOT, 'assets', 'presidency-logo.png'), path.join(OUT, 'presidency-logo.png'));
  fs.copyFileSync(path.join(ROOT, 'assets', 'harvest-logo.png'), path.join(OUT, 'harvest-logo.png'));
  fs.copyFileSync(path.join(ROOT, 'reference', 'assets', 'header-logos@2x.png'), path.join(OUT, 'header-logos-full.png'));
  const CLEAN_PARTNERS = [
    'partner-nabard.png',
    'partner-icar.png',
    'partner-tata.png',
    'partner-bosch.png',
    'partner-corteva.png',
    'partner-iitb.png',
    'partner-cropin.png',
    'partner-wwf.png',
  ];
  CLEAN_PARTNERS.forEach((name, idx) => {
    const srcP = path.join(ROOT, 'assets', name);
    if (fs.existsSync(srcP)) fs.copyFileSync(srcP, path.join(OUT, `partner-${idx + 1}.png`));
  });

  // Create WebP cutout of robot-cutout.png (preserving alpha transparency)
  const robotData = await page.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 900 / img.naturalWidth);
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: c.toDataURL('image/webp', 0.88), w, h, srcW: img.naturalWidth, srcH: img.naturalHeight };
  }, `http://127.0.0.1:${port}/reference/mobile/robot-cutout.png`);
  fs.writeFileSync(path.join(OUT, 'robot-cutout.webp'), Buffer.from(robotData.dataUrl.split(',')[1], 'base64'));
  console.log(`robot-cutout.webp: ${robotData.srcW}x${robotData.srcH} -> ${robotData.w}x${robotData.h}`);

  // Crop every exact box
  const cache = new Map();
  for (const job of CROPS) {
    if (!cache.has(job.src)) cache.set(job.src, `http://127.0.0.1:${port}/${job.src}`);
    const dataUrl = await page.evaluate(async ({ url, box, type, q }) => {
      window.__imgCache = window.__imgCache || {};
      let img = window.__imgCache[url];
      if (!img) {
        img = new Image();
        img.src = url;
        await img.decode();
        window.__imgCache[url] = img;
      }
      const [l, t, r, b] = box;
      const w = r - l;
      const h = b - t;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, l, t, w, h, 0, 0, w, h);
      return c.toDataURL(type, q);
    }, { url: cache.get(job.src), box: job.box, type: job.type, q: job.q });

    fs.writeFileSync(path.join(OUT, job.out), Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log(`CROPPED ${job.out} (${job.box[2] - job.box[0]}x${job.box[3] - job.box[1]})`);
  }
} finally {
  await browser.close();
  server.close();
}
