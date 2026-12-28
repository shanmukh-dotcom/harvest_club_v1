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

try {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const outDir = path.join(rootDir, 'out');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  // 1. Snap 1536x1024 default enhanced
  {
    const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
    await page.goto(`http://127.0.0.1:${port}/index.html?snap=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(outDir, 'enhanced-1536x1024.png') });
    console.log('Saved out/enhanced-1536x1024.png');
    await page.close();
  }

  // 2. Snap 1920x970 default enhanced and measure
  {
    const page = await browser.newPage({ viewport: { width: 1920, height: 970 } });
    await page.goto(`http://127.0.0.1:${port}/index.html?snap=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(outDir, 'enhanced-1920x970.png') });
    console.log('Saved out/enhanced-1920x970.png');

    const computed = await page.evaluate(() => {
      const g = (sel) => document.querySelector(sel);
      const cs = (el) => el ? window.getComputedStyle(el) : null;
      const r = (el) => el ? el.getBoundingClientRect() : null;

      const navbar = g('.navbar');
      const presLogo = g('.navbar__logo-presidency');
      const harvLogo = g('.navbar__logo-harvest');
      const divider = g('.navbar__divider');
      const link = g('.navbar__link');
      const btn = g('.navbar__actions .btn-primary');
      const burger = g('.navbar__hamburger');
      const railLabel = g('.social-rail__label');
      const railLine = g('.social-rail__line');
      const railIcon1 = g('[data-ref="rail-icon-instagram"]');
      const railIcon2 = g('[data-ref="rail-icon-linkedin"]');

      const r1 = r(railIcon1);
      const r2 = r(railIcon2);
      const iconCenterGap = r1 && r2 ? Math.abs((r2.top + r2.height / 2) - (r1.top + r1.height / 2)) : 0;

      return {
        navbarHeight: r(navbar)?.height,
        presLogo: { w: r(presLogo)?.width, h: r(presLogo)?.height },
        harvLogo: { w: r(harvLogo)?.width, h: r(harvLogo)?.height },
        dividerHeight: r(divider)?.height,
        linkFontSize: cs(link)?.fontSize,
        linkFontWeight: cs(link)?.fontWeight,
        btn: { w: r(btn)?.width, h: r(btn)?.height, fontSize: cs(btn)?.fontSize },
        burger: { w: r(burger)?.width, h: r(burger)?.height },
        railLabel: { fontSize: cs(railLabel)?.fontSize, color: cs(railLabel)?.color },
        railLineHeight: r(railLine)?.height,
        railIconBox: { w: r(railIcon1)?.width, h: r(railIcon1)?.height },
        railIconCenterGap: iconCenterGap,
      };
    });
    console.log('COMPUTED_1920x970_START');
    console.log(JSON.stringify(computed, null, 2));
    console.log('COMPUTED_1920x970_END');
    await page.close();
  }

  // 3. Snap 1536x1024 ref mode
  {
    const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
    await page.goto(`http://127.0.0.1:${port}/index.html?snap=1&ref=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(outDir, 'ref-1536x1024.png') });
    console.log('Saved out/ref-1536x1024.png');
    await page.close();
  }

  // 4. Snap 1920x970 ref mode for comparison
  {
    const page = await browser.newPage({ viewport: { width: 1920, height: 970 } });
    await page.goto(`http://127.0.0.1:${port}/index.html?snap=1&ref=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);

    const refComputed = await page.evaluate(() => {
      const g = (sel) => document.querySelector(sel);
      const cs = (el) => el ? window.getComputedStyle(el) : null;
      const r = (el) => el ? el.getBoundingClientRect() : null;

      const navbar = g('.navbar');
      const presLogo = g('.navbar__logo-presidency');
      const harvLogo = g('.navbar__logo-harvest');
      const divider = g('.navbar__divider');
      const link = g('.navbar__link');
      const btn = g('.navbar__actions .btn-primary');
      const burger = g('.navbar__hamburger');
      const railLabel = g('.social-rail__label');
      const railLine = g('.social-rail__line');
      const railIcon1 = g('[data-ref="rail-icon-instagram"]');
      const railIcon2 = g('[data-ref="rail-icon-linkedin"]');

      const r1 = r(railIcon1);
      const r2 = r(railIcon2);
      const iconCenterGap = r1 && r2 ? Math.abs((r2.top + r2.height / 2) - (r1.top + r1.height / 2)) : 0;

      return {
        navbarHeight: r(navbar)?.height,
        presLogo: { w: r(presLogo)?.width, h: r(presLogo)?.height },
        harvLogo: { w: r(harvLogo)?.width, h: r(harvLogo)?.height },
        dividerHeight: r(divider)?.height,
        linkFontSize: cs(link)?.fontSize,
        linkFontWeight: cs(link)?.fontWeight,
        btn: { w: r(btn)?.width, h: r(btn)?.height, fontSize: cs(btn)?.fontSize },
        burger: { w: r(burger)?.width, h: r(burger)?.height },
        railLabel: { fontSize: cs(railLabel)?.fontSize, color: cs(railLabel)?.color },
        railLineHeight: r(railLine)?.height,
        railIconBox: { w: r(railIcon1)?.width, h: r(railIcon1)?.height },
        railIconCenterGap: iconCenterGap,
      };
    });
    console.log('REF_COMPUTED_1920x970_START');
    console.log(JSON.stringify(refComputed, null, 2));
    console.log('REF_COMPUTED_1920x970_END');
    await page.close();
  }

  await browser.close();
} finally {
  server.close();
}
