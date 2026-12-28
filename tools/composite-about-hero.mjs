// tools/composite-about-hero.mjs
// Decodes the image-generator outpainted JPEG, measures exact pixel alignment against
// assets/about-hero.png, and composites the original hero photo ON TOP (unchanged!) with:
//   1. Feathered replacement of only the sky text/underline box ("CULTIVATING INNOVATION...")
//   2. Invisible feathered seam at x=626..643 into the outpainted right extension
// Outputs:
//   - assets/about-hero-clean.png (644x419, for 1440x960 so hexagons/arm stay 100% uncropped)
//   - assets/about-hero-wide.png  (1124x419, for wide windows up to ~2.15:1)
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const OUTPAINT_JPG = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/hero_outpainted_1798355970561.jpg';
const ORIG_PATH = 'assets/about-hero.png';
const GUIDE_X = 380;
const GUIDE_W = 744;
const GUIDE_H = 419;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

// Decode and resample JPEG to exact 744x419 via Playwright canvas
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
  }, { b64: jpgBase64, w: GUIDE_W, h: GUIDE_H });
  console.log(`Decoded outpainted JPG: ${dataUrl.natW}x${dataUrl.natH} -> ${GUIDE_W}x${GUIDE_H}`);
  extPng = PNG.sync.read(Buffer.from(dataUrl.url.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

const orig = PNG.sync.read(fs.readFileSync(ORIG_PATH));
const W = orig.width;   // 644
const H = orig.height;  // 419

// Find best integer offset (dx, dy) aligning extPng to orig[GUIDE_X..W]
// Sample on stable feature region (arm + hexagons + tires): orig x=410..620, y=145..375
let best = { err: Infinity, dx: 0, dy: 0 };
for (let dy = -6; dy <= 6; dy++) {
  for (let dx = -6; dx <= 6; dx++) {
    let sum = 0, cnt = 0;
    for (let y = 150; y <= 370; y += 3) {
      const ey = y + dy;
      if (ey < 0 || ey >= GUIDE_H) continue;
      for (let x = 415; x <= 618; x += 3) {
        const ex = (x - GUIDE_X) + dx;
        if (ex < 0 || ex >= GUIDE_W) continue;
        const oi = (y * W + x) * 4;
        const ei = (ey * GUIDE_W + ex) * 4;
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

// Helper to sample extPng at original-space coordinate (ox, oy) using best offset
function sampleExt(ox, oy) {
  const ex = clamp(ox - GUIDE_X + best.dx, 0, GUIDE_W - 1);
  const ey = clamp(oy + best.dy, 0, GUIDE_H - 1);
  const i = (ey * GUIDE_W + ex) * 4;
  return [extPng.data[i], extPng.data[i + 1], extPng.data[i + 2]];
}

// Compute subtle color-match offset in sky text perimeter so patch blends invisibly
let sr = 0, sg = 0, sb = 0, sn = 0;
for (let y = 24; y <= 126; y += 2) {
  for (let x = 468; x <= 622; x += 2) {
    if (x > 478 && x < 616 && y > 30 && y < 118) continue; // skip text interior
    const oi = (y * W + x) * 4;
    const ec = sampleExt(x, y);
    sr += orig.data[oi] - ec[0];
    sg += orig.data[oi + 1] - ec[1];
    sb += orig.data[oi + 2] - ec[2];
    sn++;
  }
}
const skyShift = [sr / sn, sg / sn, sb / sn];
console.log('Sky perimeter color shift:', skyShift.map(v => +v.toFixed(1)));

// Subtle color match along right seam (x=626..640, y=0..418)
function sampleExtMatched(ox, oy, applySkyShift) {
  const ec = sampleExt(ox, oy);
  if (!applySkyShift) return ec;
  return [
    clamp(ec[0] + skyShift[0], 0, 255),
    clamp(ec[1] + skyShift[1], 0, 255),
    clamp(ec[2] + skyShift[2], 0, 255),
  ];
}

// Alpha mask for ONLY the printed text + faint green underline in the sky
// Text box measured earlier: x=484..613, y=33..111; underline extends slightly below ~y=116
function textMask(x, y) {
  const innerL = 476, innerR = 619, innerT = 26, innerB = 122;
  const pad = 12;
  if (x < innerL - pad || x > innerR + pad || y < innerT - pad || y > innerB + pad) return 0;
  const wl = smoothstep((x - (innerL - pad)) / pad);
  const wr = smoothstep(((innerR + pad) - x) / pad);
  const wt = smoothstep((y - (innerT - pad)) / pad);
  const wb = smoothstep(((innerB + pad) - y) / pad);
  return Math.min(wl, wr, wt, wb);
}

// Composite 1: assets/about-hero-clean.png (644x419) — original photo untouched except text patch
const clean = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const oi = (y * W + x) * 4;
    const m = textMask(x, y);
    if (m <= 0) {
      clean.data[oi] = orig.data[oi];
      clean.data[oi + 1] = orig.data[oi + 1];
      clean.data[oi + 2] = orig.data[oi + 2];
    } else {
      const ec = sampleExtMatched(x, y, true);
      clean.data[oi] = Math.round(lerp(orig.data[oi], ec[0], m));
      clean.data[oi + 1] = Math.round(lerp(orig.data[oi + 1], ec[1], m));
      clean.data[oi + 2] = Math.round(lerp(orig.data[oi + 2], ec[2], m));
    }
    clean.data[oi + 3] = 255;
  }
}

// Composite 2: assets/about-hero-wide.png (GUIDE_X + GUIDE_W - best.dx = ~1124x419)
// Keep clean original left up to x=626, feather invisibly across x=626..643 into outpaint!
const totalW = GUIDE_X + GUIDE_W - Math.max(0, best.dx);
const wide = new PNG({ width: totalW, height: H });

// Build gentle vertical gain/shift profile from seam x=628..642 so seam lighting matches seamlessly
const seamDelta = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let x = 629; x <= 641; x++) {
    const ci = (y * W + x) * 4;
    const ec = sampleExt(x, y);
    dr += clean.data[ci] - ec[0];
    dg += clean.data[ci + 1] - ec[1];
    db += clean.data[ci + 2] - ec[2];
    cnt++;
  }
  seamDelta[y * 3] = dr / cnt;
  seamDelta[y * 3 + 1] = dg / cnt;
  seamDelta[y * 3 + 2] = db / cnt;
}
// Smooth vertical seam delta heavily to avoid introducing any horizontal banding
const seamDeltaSmooth = new Float32Array(H * 3);
for (let y = 0; y < H; y++) {
  let dr = 0, dg = 0, db = 0, cnt = 0;
  for (let k = Math.max(0, y - 24); k <= Math.min(H - 1, y + 24); k++) {
    dr += seamDelta[k * 3]; dg += seamDelta[k * 3 + 1]; db += seamDelta[k * 3 + 2]; cnt++;
  }
  seamDeltaSmooth[y * 3] = dr / cnt;
  seamDeltaSmooth[y * 3 + 1] = dg / cnt;
  seamDeltaSmooth[y * 3 + 2] = db / cnt;
}

for (let y = 0; y < H; y++) {
  for (let x = 0; x < totalW; x++) {
    const wo = (y * totalW + x) * 4;
    if (x < 626) {
      const ci = (y * W + x) * 4;
      wide.data[wo] = clean.data[ci];
      wide.data[wo + 1] = clean.data[ci + 1];
      wide.data[wo + 2] = clean.data[ci + 2];
      wide.data[wo + 3] = 255;
    } else if (x < W) {
      const t = smoothstep((x - 626) / (W - 1 - 626));
      const ci = (y * W + x) * 4;
      const ec = sampleExt(x, y);
      // Match edge lighting smoothly inside seam
      const mr = clamp(ec[0] + seamDeltaSmooth[y * 3], 0, 255);
      const mg = clamp(ec[1] + seamDeltaSmooth[y * 3 + 1], 0, 255);
      const mb = clamp(ec[2] + seamDeltaSmooth[y * 3 + 2], 0, 255);
      wide.data[wo] = Math.round(lerp(clean.data[ci], mr, t));
      wide.data[wo + 1] = Math.round(lerp(clean.data[ci + 1], mg, t));
      wide.data[wo + 2] = Math.round(lerp(clean.data[ci + 2], mb, t));
      wide.data[wo + 3] = 255;
    } else {
      const ec = sampleExt(x, y);
      // Decay seam color adjustment smoothly over 90px into pure outpainted image
      const decay = 1 - smoothstep((x - W) / 90);
      wide.data[wo] = Math.round(clamp(ec[0] + seamDeltaSmooth[y * 3] * decay, 0, 255));
      wide.data[wo + 1] = Math.round(clamp(ec[1] + seamDeltaSmooth[y * 3 + 1] * decay, 0, 255));
      wide.data[wo + 2] = Math.round(clamp(ec[2] + seamDeltaSmooth[y * 3 + 2] * decay, 0, 255));
      wide.data[wo + 3] = 255;
    }
  }
}

fs.writeFileSync('assets/about-hero-clean.png', PNG.sync.write(clean));
fs.writeFileSync('assets/about-hero-wide.png', PNG.sync.write(wide));
console.log(`Wrote assets/about-hero-clean.png (${W}x${H}) and assets/about-hero-wide.png (${totalW}x${H})`);
