// tools/verify-m-site.mjs — Full QA & screenshots for /m/ phone site (360x800, 412x915, Join sheet, Connect form)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });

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

const PAGES = ['home.html', 'story.html', 'events.html', 'people.html', 'connect.html'];
const VPS = [[360, 800], [412, 915]];

const browser = await chromium.launch();
const errors = [];
const failed = [];

try {
  for (const [vw, vh] of VPS) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${vw}x${vh}: ${m.text()}`); });
    page.on('requestfailed', (r) => failed.push(`${vw}x${vh}: ${r.url()} (${r.failure()?.errorText})`));

    for (const file of PAGES) {
      const slug = file.replace('.html', '');
      await page.goto(`http://127.0.0.1:${port}/m/${file}`, { waitUntil: 'networkidle' });
      await page.evaluate(async () => { await document.fonts.ready; });
      await page.evaluate(async () => {
        const step = Math.max(220, window.innerHeight * 0.75);
        for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 70));
        }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 380));
      });

      const report = await page.evaluate(() => {
        const doc = document.documentElement;
        const brokenImgs = [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
        const hiddenFades = [...document.querySelectorAll('.m-fade')].filter((el) => getComputedStyle(el).opacity === '0').length;
        const smallTaps = [];
        for (const el of document.querySelectorAll('.m-app a, .m-app button, .m-tabbar a, .m-tabbar button')) {
          if (el.closest('[hidden]')) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.height < 43.5 || r.width < 43.5) {
            smallTaps.push(`${el.className || el.tagName}(${Math.round(r.width)}x${Math.round(r.height)})`);
          }
        }
        let minContentFont = 999;
        let minEl = '';
        const w = document.createTreeWalker(document.querySelector('.m-app'), NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          if (!n.nodeValue.trim()) continue;
          const el = n.parentElement;
          if (!el || el.closest('[hidden]')) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < minContentFont) {
            minContentFont = fs;
            minEl = `${el.className || el.tagName}:${n.nodeValue.trim().slice(0, 18)}`;
          }
        }
        return {
          scrollW: doc.scrollWidth,
          innerW: innerWidth,
          scrollH: doc.scrollHeight,
          brokenImgs,
          hiddenFades,
          smallTaps,
          minContentFont,
          minEl,
        };
      });
      console.log(`m/${file} ${vw}x${vh}:`, JSON.stringify(report));
      // Hide fixed bar only for fullPage stitch so mid-page content isn't covered; live top shot shows it!
      await page.addStyleTag({ content: '.m-tabbar { visibility: hidden !important; }' });
      await page.screenshot({ path: path.join(OUT, `m-${slug}-${vw}x${vh}.png`), fullPage: true });
      await page.addStyleTag({ content: '.m-tabbar { visibility: visible !important; }' });
      if (vw === 412 && vh === 915 && file === 'home.html') {
        await page.screenshot({ path: path.join(OUT, 'm-home-viewport-412x915.png') });
      }
    }
    await ctx.close();
  }

  // Test Join sheet + Connect form at 390x844
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/m/home.html`, { waitUntil: 'networkidle' });
  await page.click('.m-tab-join');
  await page.waitForTimeout(260);
  await page.fill('#m-join-name', 'Rohan Test');
  await page.fill('#m-join-email', 'rohan@presidencyuniversity.in');
  await page.click('.m-sheet-step:not([hidden]) [data-join-next]');
  await page.waitForTimeout(150);
  await page.click('.m-choice[data-choice="AI"]');
  await page.click('.m-choice[data-choice="Robotics"]');
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(OUT, 'm-join-step2-390x844.png') });
  await page.click('.m-sheet-step:not([hidden]) [data-join-next]');
  await page.selectOption('#m-join-year', '2nd Year');
  await page.fill('#m-join-branch', 'CSE');
  await page.click('.m-sheet-step:not([hidden]) [data-join-next]');
  const joinNotice = await page.textContent('#m-join-notice');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);
  const sheetClosed = await page.evaluate(() => document.getElementById('m-join-backdrop')?.hasAttribute('hidden'));
  console.log('JOIN_TEST:', JSON.stringify({ joinNotice, sheetClosed }));

  // Test Connect form
  await page.goto(`http://127.0.0.1:${port}/m/connect.html`, { waitUntil: 'networkidle' });
  await page.click('.m-pill-tab[data-topic="Partner"]');
  await page.fill('#m-c-name', 'Partner User');
  await page.fill('#m-c-email', 'partner@example.com');
  await page.fill('#m-c-message', 'Let us collaborate.');
  await page.click('#m-connect-form button[type="submit"]');
  const connectNotice = await page.textContent('#m-connect-msg');
  console.log('CONNECT_TEST:', JSON.stringify({ connectNotice }));

  await ctx.close();
  console.log('ERRORS:', errors.length, JSON.stringify(errors));
  console.log('FAILED:', failed.length, JSON.stringify(failed));
} finally {
  await browser.close();
  server.close();
}
