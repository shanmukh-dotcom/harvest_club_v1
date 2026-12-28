// tools/composite-collab-hero.mjs
// Resamples collab_hero_outpainted_1798374824692.jpg to exact 468x263 guide dimensions,
// aligns pixel-perfectly against assets/collab-hero.png, and composites the original
// handshake + campus + printed text photo completely unchanged on the right.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const HERO_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/collab_hero_outpainted_1798374824692.jpg';
const ORIG_PATH = 'assets/collab-hero.png';
const GW = 468, GH = 263, OVERLAP = 200, SRC_X = 16; // collab-hero.png starts at ref x=622 (guide overlap started at x=606)
const EXT_END = GW - OVERLAP; // 268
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
const W = orig.width;   // 817
const H = orig.height;  // 263

let best = { err: Infinity, dx: 0, dy: 0 };
for (let dy = -6; dy <= 6; dy++) {
  for (let dx = -6; dx <= 6; dx++) {
    let sum = 0, cnt = 0;
    for (let y = 15; y <= 245; y += 3) {
      const ey = y + dy;
      if (ey < 0 || ey >= GH) continue;
      for (let x = 20; x <= 170; x += 3) {
        const ex = EXT_END + (x + SRC_X) + dx;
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
console.log('Best collab hero alignment:', best);

const SHIFT_X = EXT_END + SRC_X; // 284
const totalW = SHIFT_X + W;      // 1101
const wide = new PNG({ width: totalW, height: H });
const SEAM_L = 0, SEAM_R = 46;

function sampleExt(ox, oy) {
  const ex = clamp(Math.round(ox + SHIFT_X + best.dx), 0, GW - 1);
  const ey = clamp(Math.round(oy + best.dy), 0, GH - 1);
  const i = (ey * GW + ex) * 4;
  return [heroExt.data[i], heroExt.data[i + 1], heroExt.data[i + 2]];
}

const seamDelta = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let ox = 10; ox <= 34; ox++) {
    const oi = (y * W + ox) * 4, ec = sampleExt(ox, y);
    dr += orig.data[oi] - ec[0]; dg += orig.data[oi + 1] - ec[1]; db += orig.data[oi + 2] - ec[2]; cnt++;
  }
  seamDelta[y * 3] = dr / cnt; seamDelta[y * 3 + 1] = dg / cnt; seamDelta[y * 3 + 2] = db / cnt;
}
const seamSmooth = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let k = Math.max(0, y - 20); k <= Math.min(H - 1, y + 20); k++) {
    dr += seamDelta[k * 3]; dg += seamDelta[k * 3 + 1]; db += seamDelta[k * 3 + 2]; cnt++;
  }
  seamSmooth[y * 3] = dr / cnt; seamSmooth[y * 3 + 1] = dg / cnt; seamSmooth[y * 3 + 2] = db / cnt;
}

for (let y = 0; y < H; y++) {
  for (let wx = 0; wx < totalW; wx++) {
    const ox = wx - SHIFT_X;
    const wo = (y * totalW + wx) * 4;
    if (ox < SEAM_L) {
      const ec = sampleExt(ox, y);
      const decay = 1 - smoothstep((SEAM_L - ox) / 140);
      wide.data[wo] = Math.round(clamp(ec[0] + seamSmooth[y * 3] * decay, 0, 255));
      wide.data[wo + 1] = Math.round(clamp(ec[1] + seamSmooth[y * 3 + 1] * decay, 0, 255));
      wide.data[wo + 2] = Math.round(clamp(ec[2] + seamSmooth[y * 3 + 2] * decay, 0, 255));
      wide.data[wo + 3] = 255;
    } else if (ox < SEAM_R) {
      const t = smoothstep((ox - SEAM_L) / (SEAM_R - SEAM_L));
      const ec = sampleExt(ox, y);
      const oi = (y * W + ox) * 4;
      wide.data[wo] = Math.round(lerp(clamp(ec[0] + seamSmooth[y * 3], 0, 255), orig.data[oi], t));
      wide.data[wo + 1] = Math.round(lerp(clamp(ec[1] + seamSmooth[y * 3 + 1], 0, 255), orig.data[oi + 1], t));
      wide.data[wo + 2] = Math.round(lerp(clamp(ec[2] + seamSmooth[y * 3 + 2], 0, 255), orig.data[oi + 2], t));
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

fs.writeFileSync('assets/collab-hero-wide.png', PNG.sync.write(wide));
console.log(`Wrote assets/collab-hero-wide.png (${totalW}x${H})`);
