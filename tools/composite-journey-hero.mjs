// tools/composite-journey-hero.mjs
// Resamples the image-generator left outpaint JPEG to exact 521x293 guide dimensions,
// aligns pixel-perfectly against assets/journey-hero.png, and composites the original photo
// unchanged on the right with a seamless feathered join.
// Output: assets/journey-hero-wide.png (~1088x293)
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const OUTPAINT_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/journey_hero_outpainted_left_1798363779863.jpg';
const ORIG_PATH = 'assets/journey-hero.png';
const GW = 521, GH = 293, OVERLAP = 186, SRC_X = 35;
const EXT_END = GW - OVERLAP; // 335

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

const jpgBase64 = fs.readFileSync(OUTPAINT_JPG).toString('base64');
const browser = await chromium.launch();
let extPng;
try {
  const page = await browser.newPage();
  const dataUrl = await page.evaluate(async ({ b64, w, h }) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return { url: cv.toDataURL('image/png'), natW: img.naturalWidth, natH: img.naturalHeight };
  }, { b64: jpgBase64, w: GW, h: GH });
  console.log(`Decoded outpaint JPG: ${dataUrl.natW}x${dataUrl.natH} -> ${GW}x${GH}`);
  extPng = PNG.sync.read(Buffer.from(dataUrl.url.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

const orig = PNG.sync.read(fs.readFileSync(ORIG_PATH));
const W = orig.width;   // 788
const H = orig.height;  // 293

// Align extPng[EXT_END..GW] against orig[SRC_X..SRC_X+OVERLAP]
// Use stable sprout leaf + water-drop + soil zone: orig x=130..215, y=45..265
let best = { err: Infinity, dx: 0, dy: 0 };
for (let dy = -6; dy <= 6; dy++) {
  for (let dx = -6; dx <= 6; dx++) {
    let sum = 0, cnt = 0;
    for (let y = 45; y <= 265; y += 3) {
      const ey = y + dy;
      if (ey < 0 || ey >= GH) continue;
      for (let x = 130; x <= 215; x += 3) {
        const ex = EXT_END + (x - SRC_X) + dx;
        if (ex < 0 || ex >= GW) continue;
        const oi = (y * W + x) * 4;
        const ei = (ey * GW + ex) * 4;
        sum += Math.abs(orig.data[oi] - extPng.data[ei])
             + Math.abs(orig.data[oi + 1] - extPng.data[ei + 1])
             + Math.abs(orig.data[oi + 2] - extPng.data[ei + 2]);
        cnt++;
      }
    }
    const avg = sum / (cnt * 3);
    if (avg < best.err) best = { err: avg, dx, dy };
  }
}
console.log('Best alignment offset:', best);

// Compose final wide canvas: left (EXT_END px outpaint) + (W - SRC_X) px original region
// Wait: ext coordinate corresponding to orig x=0 is ex = EXT_END - SRC_X + best.dx
const SHIFT_X = EXT_END - SRC_X; // 300: wideX = ox + 300
const totalW = SHIFT_X + W;      // 1088
const wide = new PNG({ width: totalW, height: H });

// Join zone inside orig coords: blend across orig x=135..175 (keeps outpaint clean hills+wrist+leaf icon left,
// original sprout+rings+campus+text+dots 100% untouched right!)
const SEAM_L = 135;
const SEAM_R = 175;

function sampleExt(ox, oy) {
  const ex = clamp(Math.round(ox + SHIFT_X + best.dx), 0, GW - 1);
  const ey = clamp(Math.round(oy + best.dy), 0, GH - 1);
  const i = (ey * GW + ex) * 4;
  return [extPng.data[i], extPng.data[i + 1], extPng.data[i + 2]];
}

// Compute subtle smooth vertical delta at seam (orig x=145..165)
const seamDelta = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let ox = 148; ox <= 162; ox++) {
    const oi = (y * W + ox) * 4;
    const ec = sampleExt(ox, y);
    dr += orig.data[oi] - ec[0];
    dg += orig.data[oi + 1] - ec[1];
    db += orig.data[oi + 2] - ec[2];
    cnt++;
  }
  seamDelta[y * 3] = dr / cnt;
  seamDelta[y * 3 + 1] = dg / cnt;
  seamDelta[y * 3 + 2] = db / cnt;
}
const seamSmooth = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let k = Math.max(0, y - 24); k <= Math.min(H - 1, y + 24); k++) {
    dr += seamDelta[k * 3]; dg += seamDelta[k * 3 + 1]; db += seamDelta[k * 3 + 2]; cnt++;
  }
  seamSmooth[y * 3] = dr / cnt;
  seamSmooth[y * 3 + 1] = dg / cnt;
  seamSmooth[y * 3 + 2] = db / cnt;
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
      const er = clamp(ec[0] + seamSmooth[y * 3], 0, 255);
      const eg = clamp(ec[1] + seamSmooth[y * 3 + 1], 0, 255);
      const eb = clamp(ec[2] + seamSmooth[y * 3 + 2], 0, 255);
      const oi = (y * W + ox) * 4;
      wide.data[wo] = Math.round(lerp(er, orig.data[oi], t));
      wide.data[wo + 1] = Math.round(lerp(eg, orig.data[oi + 1], t));
      wide.data[wo + 2] = Math.round(lerp(eb, orig.data[oi + 2], t));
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

fs.writeFileSync('assets/journey-hero-wide.png', PNG.sync.write(wide));
// Remove unused temporary raw crop
if (fs.existsSync('assets/journey-hero-raw.png')) fs.unlinkSync('assets/journey-hero-raw.png');
console.log(`Wrote assets/journey-hero-wide.png (${totalW}x${H})`);
