import fs from 'node:fs';
import { PNG } from 'pngjs';

function readPng(p) { return PNG.sync.read(fs.readFileSync(p)); }
function writePng(p, png) { fs.writeFileSync(p, PNG.sync.write(png)); }

function crop(src, x, y, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const si = ((y + dy) * src.width + (x + dx)) * 4;
      const di = (dy * w + dx) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = src.data[si + 3];
    }
  }
  return out;
}

function tightBbox(src, x0, y0, x1, y1, thr = 235) {
  let minX = x1, maxX = x0, minY = y1, maxY = y0, found = false;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * src.width + x) * 4;
      if (src.data[i+3] > 20 && (src.data[i] < thr || src.data[i+1] < thr || src.data[i+2] < thr)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  return found ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null;
}

function padBox(b, pad, maxW, maxH) {
  const x = Math.max(0, b.x - pad);
  const y = Math.max(0, b.y - pad);
  const x2 = Math.min(maxW, b.x + b.w + pad);
  const y2 = Math.min(maxH, b.y + b.h + pad);
  return { x, y, w: x2 - x, h: y2 - y };
}

function blit(dst, src, dx, dy) {
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      const si = (y * src.width + x) * 4;
      const tx = dx + x, ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= dst.width || ty >= dst.height) continue;
      const di = (ty * dst.width + tx) * 4;
      dst.data[di] = src.data[si];
      dst.data[di + 1] = src.data[si + 1];
      dst.data[di + 2] = src.data[si + 2];
      dst.data[di + 3] = src.data[si + 3];
    }
  }
}

fs.mkdirSync('assets', { recursive: true });

// 1. Copy full-res @2x hero & wordmark assets
fs.copyFileSync('reference/assets/wordmark@2x.png', 'assets/wordmark@2x.png');
fs.copyFileSync('reference/assets/hero-robot@2x.png', 'assets/hero-robot@2x.png');
console.log('Copied assets/wordmark@2x.png and assets/hero-robot@2x.png');

// 2. Crop Presidency & HARVEST logos separately from header-logos@2x.png (leaving out 50 Years badge)
const hl = readPng('reference/assets/header-logos@2x.png');

// Presidency crest + wordmark (y=0..107 excludes tagline below)
const presMainB = padBox(tightBbox(hl, 0, 0, 415, 107, 238), 2, hl.width, 108);
const presMain = crop(hl, presMainB.x, presMainB.y, presMainB.w, presMainB.h);
writePng('assets/presidency-logo.png', presMain);
console.log('presidency-logo.png:', presMainB);

// Presidency tagline ("GAIN MORE KNOWLEDGE / REACH GREATER HEIGHTS")
const presTagB = padBox(tightBbox(hl, 0, 109, 250, hl.height - 1, 238), 2, hl.width, hl.height);
const presTag = crop(hl, presTagB.x, presTagB.y, presTagB.w, presTagB.h);
writePng('assets/presidency-tagline.png', presTag);
console.log('presidency-tagline.png:', presTagB);

// HARVEST circular emblem (x=675..832)
const hMarkB = padBox(tightBbox(hl, 675, 0, 832, hl.height - 1, 238), 2, hl.width, hl.height);
const hMark = crop(hl, hMarkB.x, hMarkB.y, hMarkB.w, hMarkB.h);
console.log('harvest mark bbox:', hMarkB);

// HARVEST wordmark text WITHOUT tagline (x=833..1199, y=55..158)
const hTextB = padBox(tightBbox(hl, 833, 55, hl.width - 1, hl.height - 1, 238), 2, hl.width, hl.height);
const hText = crop(hl, hTextB.x, hTextB.y, hTextB.w, hTextB.h);
console.log('harvest text bbox:', hTextB);

// Compose combined HARVEST header logo at 2x (vertically centered, crisp white #FDFDFD canvas)
const gap = 22;
const canvasH = Math.max(hMark.height, hText.height);
const canvasW = hMark.width + gap + hText.width;
const hCombined = new PNG({ width: canvasW, height: canvasH });
for (let i = 0; i < hCombined.data.length; i += 4) {
  hCombined.data[i] = 253; hCombined.data[i+1] = 253; hCombined.data[i+2] = 253; hCombined.data[i+3] = 255;
}
blit(hCombined, hMark, 0, Math.round((canvasH - hMark.height) / 2));
blit(hCombined, hText, hMark.width + gap, Math.round((canvasH - hText.height) / 2) + 2);
writePng('assets/harvest-logo.png', hCombined);
console.log('harvest-logo.png:', { w: canvasW, h: canvasH });

// Also save separate mark & text in case later subpages need tighter alignment
writePng('assets/harvest-mark.png', hMark);
writePng('assets/harvest-wordmark-sm.png', hText);
