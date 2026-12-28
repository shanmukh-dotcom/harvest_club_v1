import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const server = http.createServer((req, res) => {
  const filePath = path.join(rootDir, 'tools', 'test-fonts.html');
  res.writeHead(200, { 'Content-Type': 'text/html' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

try {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { await document.fonts.ready; });

  const metrics = await page.evaluate(() => {
    const fonts = ['barlow', 'oswald', 'roboto', 'fjalla'];
    const results = {};
    for (const f of fonts) {
      const el = document.getElementById(f);
      el.textContent = 'STRONGER'; // Test exact single word
      const rect = el.getBoundingClientRect();
      results[f] = {
        width: Math.round(rect.width * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
      };
    }
    return results;
  });

  console.log(`\n========================================================`);
  console.log(`DISPLAY FONT CANDIDATE EVALUATION:`);
  console.log(`Reference Target width for 'STRONGER': 371px (at ~72px font-size)`);
  console.log(`========================================================`);
  for (const [font, m] of Object.entries(metrics)) {
    const delta = Math.abs(m.width - 371);
    console.log(`Font: ${font.padEnd(10)} Rendered: ${m.width}px x ${m.height}px  (Delta: ${delta.toFixed(1)}px)`);
  }
  console.log(`========================================================\n`);

  await browser.close();
} finally {
  server.close();
}
