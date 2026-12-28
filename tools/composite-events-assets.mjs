// tools/composite-events-assets.mjs
// 1. Composites assets/events-hero.png (unchanged on right) onto events_hero_outpainted_v2.jpg
//    -> assets/events-hero-wide.png (1042x273)
// 2. Resamples events_featured_clean.jpg (exact 356:174 ratio) -> assets/events-featured.png
// 3. Converts events_next_sprout_clean.jpg -> assets/events-next-sprout-clean.png
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const HERO_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/events_hero_outpainted_v2_1798371205641.jpg';
const FEAT_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/events_featured_clean_1798371171612.jpg';
const SPROUT_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/events_next_sprout_clean_1798371169551.jpg';

const GW = 485, GH = 273, OVERLAP = 215, SRC_X = 40;
const EXT_END = GW - OVERLAP; // 270
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

const browser = await chromium.launch();
let heroExt, featUrl, sproutUrl;
try {
  const page = await browser.newPage();

  // 1. Decode outpainted hero JPG -> 485x273
  const heroB64 = fs.readFileSync(HERO_JPG).toString('base64');
  const heroData = await page.evaluate(async ({ b64, w, h }) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return cv.toDataURL('image/png');
  }, { b64: heroB64, w: GW, h: GH });
  heroExt = PNG.sync.read(Buffer.from(heroData.split(',')[1], 'base64'));

  // 2. Resample featured JPG -> exact 356:174 ratio (712x348 centered vertically)
  const featB64 = fs.readFileSync(FEAT_JPG).toString('base64');
  featUrl = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const targetW = 712, targetH = 348;
    const cv = document.createElement('canvas');
    cv.width = targetW; cv.height = targetH;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const srcRatio = img.naturalWidth / img.naturalHeight;
    const dstRatio = targetW / targetH;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (srcRatio < dstRatio) {
      sh = img.naturalWidth / dstRatio;
      sy = (img.naturalHeight - sh) * 0.42;
    } else {
      sw = img.naturalHeight * dstRatio;
      sx = (img.naturalWidth - sw) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return cv.toDataURL('image/png');
  }, featB64);

  // 3. Resample sprout JPG -> clean 444x549 PNG
  const sproutB64 = fs.readFileSync(SPROUT_JPG).toString('base64');
  sproutUrl = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const targetW = 444, targetH = 549;
    const cv = document.createElement('canvas');
    cv.width = targetW; cv.height = targetH;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return cv.toDataURL('image/png');
  }, sproutB64);
} finally {
  await browser.close();
}

fs.writeFileSync('assets/events-featured.png', Buffer.from(featUrl.split(',')[1], 'base64'));
fs.writeFileSync('assets/events-next-sprout-clean.png', Buffer.from(sproutUrl.split(',')[1], 'base64'));
console.log('Saved assets/events-featured.png (712x348) and assets/events-next-sprout-clean.png (444x549)');

// Composite original hero on top of outpaint
const orig = PNG.sync.read(fs.readFileSync('assets/events-hero.png'));
const W = orig.width;   // 812
const H = orig.height;  // 273

let best = { err: Infinity, dx: 0, dy: 0 };
for (let dy = -6; dy <= 6; dy++) {
  for (let dx = -6; dx <= 6; dx++) {
    let sum = 0, cnt = 0;
    for (let y = 30; y <= 245; y += 3) {
      const ey = y + dy;
      if (ey < 0 || ey >= GH) continue;
      for (let x = 90; x <= 250; x += 3) {
        const ex = EXT_END + (x - SRC_X) + dx;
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
console.log('Best hero alignment:', best);

const SHIFT_X = EXT_END - SRC_X; // 230
const totalW = SHIFT_X + W;      // 1042
const wide = new PNG({ width: totalW, height: H });
const SEAM_L = 88, SEAM_R = 132;

function sampleExt(ox, oy) {
  const ex = clamp(Math.round(ox + SHIFT_X + best.dx), 0, GW - 1);
  const ey = clamp(Math.round(oy + best.dy), 0, GH - 1);
  const i = (ey * GW + ex) * 4;
  return [heroExt.data[i], heroExt.data[i + 1], heroExt.data[i + 2]];
}

const seamDelta = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let ox = 100; ox <= 118; ox++) {
    const oi = (y * W + ox) * 4, ec = sampleExt(ox, y);
    dr += orig.data[oi] - ec[0]; dg += orig.data[oi + 1] - ec[1]; db += orig.data[oi + 2] - ec[2]; cnt++;
  }
  seamDelta[y * 3] = dr / cnt; seamDelta[y * 3 + 1] = dg / cnt; seamDelta[y * 3 + 2] = db / cnt;
}
const seamSmooth = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let k = Math.max(0, y - 22); k <= Math.min(H - 1, y + 22); k++) {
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

fs.writeFileSync('assets/events-hero-wide.png', PNG.sync.write(wide));
// Clean up temporary raw crops
for (const tmp of ['assets/events-featured-raw.png', 'assets/events-next-sprout.png']) {
  if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
}
console.log(`Wrote assets/events-hero-wide.png (${totalW}x${H})`);
