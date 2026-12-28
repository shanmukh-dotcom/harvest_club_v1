// tools/composite-contact-hero.mjs
// Resamples contact_hero_outpainted_1798375782072.jpg to exact 461x259 guide dimensions,
// aligns pixel-perfectly against assets/contact-hero.png, and composites the original
// campus photo + printed text completely unchanged on the right.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const HERO_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/contact_hero_outpainted_1798375782072.jpg';
const ORIG_PATH = 'assets/contact-hero.png';
const GW = 461, GH = 259, OVERLAP = 215;
const EXT_END = GW - OVERLAP; // 246
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

const browser = await chromium.launch();
let heroExt;
try {
  const page = await browser.newPage();
  const b64 = fs.readFileSync(HERO_JPG).toString('base64');
  const data = await page.evaluate(async ({ b64, w, h }) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return cv.toDataURL('image/png');
  }, { b64, w: GW, h: GH });
  heroExt = PNG.sync.read(Buffer.from(data.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

const orig = PNG.sync.read(fs.readFileSync(ORIG_PATH));
const W = orig.width;   // 891
const H = orig.height;  // 259

let best = { err: Infinity, dx: 0, dy: 0 };
for (let dy = -6; dy <= 6; dy++) {
  for (let dx = -6; dx <= 6; dx++) {
    let sum = 0, cnt = 0;
    for (let y = 15; y <= 240; y += 3) {
      const ey = y + dy;
      if (ey < 0 || ey >= GH) continue;
      for (let x = 20; x <= 190; x += 3) {
        const ex = EXT_END + x + dx;
        if (ex < 0 || ex >= GW) continue;
        const oi = (y * W + x) * 4, ei = (ey * GW + ex) * 4;
        sum += Math.abs(orig.data[oi] - heroExt.data[ei])
             + Math.abs(orig.data[oi + 1] - heroExt.data[ei + 1])
             + Math.abs(orig.data[oi + 2] - heroExt.data[ei + 2]);
        cnt++;
      }
    }
    const avg = sum / (cnt * 3);
    if (avg < best.err) best = { err: avg, dx, dy };
  }
}
console.log('Best contact hero alignment:', best);

const SHIFT_X = EXT_END; // 246
const totalW = SHIFT_X + W; // 1137
const wide = new PNG({ width: totalW, height: H });
// Keep "Ideas Grow Here" untouched (orig starts around x=100+ -> seam inside bokeh left of it? Actually orig left edge x=0..18 is white fade, text starts x=25)
const SEAM_L = 0, SEAM_R = 24;

function sampleExt(ox, oy) {
  const ex = clamp(Math.round(ox + SHIFT_X + best.dx), 0, GW - 1);
  const ey = clamp(Math.round(oy + best.dy), 0, GH - 1);
  const i = (ey * GW + ex) * 4;
  return [heroExt.data[i], heroExt.data[i + 1], heroExt.data[i + 2]];
}

for (let y = 0; y < H; y++) {
  for (let wx = 0; wx < totalW; wx++) {
    const ox = wx - SHIFT_X;
    const wo = (y * totalW + wx) * 4;
    if (ox < SEAM_L) {
      const ec = sampleExt(ox, y);
      wide.data[wo] = ec[0];
      wide.data[wo + 1] = ec[1];
      wide.data[wo + 2] = ec[2];
      wide.data[wo + 3] = 255;
    } else if (ox < SEAM_R) {
      const t = smoothstep((ox - SEAM_L) / (SEAM_R - SEAM_L));
      const ec = sampleExt(ox, y);
      const oi = (y * W + ox) * 4;
      wide.data[wo] = Math.round(lerp(ec[0], orig.data[oi], t));
      wide.data[wo + 1] = Math.round(lerp(ec[1], orig.data[oi + 1], t));
      wide.data[wo + 2] = Math.round(lerp(ec[2], orig.data[oi + 2], t));
      wide.data[wo + 3] = 255;
    } else {
      const oi = (y * W + ox) * 4;
      wide.data[wo] = orig.data[oi];
      wide.data[wo + 1] = orig.data[oi + 1];
      wide.data[wo + 2] = orig.data[oi + 2];
      wide.data[wo + 3] = 255;
    }
  }
}

fs.writeFileSync('assets/contact-hero-wide.png', PNG.sync.write(wide));
console.log(`Wrote assets/contact-hero-wide.png (${totalW}x${H})`);
