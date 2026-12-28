import fs from 'fs';
import { PNG } from 'pngjs';

// Usage: node tools/color.mjs <img> x y [w h]
const args = process.argv.slice(2);
if (args.length < 3) {
  console.error('Usage: node tools/color.mjs <img> x y [w h]');
  process.exit(1);
}

const [imgPath, xStr, yStr, wStr, hStr] = args;
const x = parseInt(xStr, 10);
const y = parseInt(yStr, 10);
const w = wStr ? parseInt(wStr, 10) : 1;
const h = hStr ? parseInt(hStr, 10) : 1;

const buf = fs.readFileSync(imgPath);
const png = PNG.sync.read(buf);

let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
let count = 0;
const counts = new Map();

for (let dy = 0; dy < h; dy++) {
  const py = y + dy;
  if (py < 0 || py >= png.height) continue;
  for (let dx = 0; dx < w; dx++) {
    const px = x + dx;
    if (px < 0 || px >= png.width) continue;
    const idx = (png.width * py + px) << 2;
    const r = png.data[idx];
    const g = png.data[idx + 1];
    const b = png.data[idx + 2];
    const a = png.data[idx + 3];

    rSum += r;
    gSum += g;
    bSum += b;
    aSum += a;
    count++;

    const key = `${r},${g},${b},${a}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
}

if (count === 0) {
  console.error('No pixels sampled (out of bounds)');
  process.exit(1);
}

const meanR = Math.round(rSum / count);
const meanG = Math.round(gSum / count);
const meanB = Math.round(bSum / count);
const meanA = Math.round(aSum / count);

let maxCount = -1;
let dominant = [meanR, meanG, meanB, meanA];
for (const [key, cnt] of counts.entries()) {
  if (cnt > maxCount) {
    maxCount = cnt;
    dominant = key.split(',').map(Number);
  }
}

function toHex(r, g, b) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0').toUpperCase()).join('');
}

console.log(`Region: [x=${x}, y=${y}, w=${w}, h=${h}] (${count} pixels sampled)`);
console.log(`Mean:     ${toHex(meanR, meanG, meanB)} rgba(${meanR}, ${meanG}, ${meanB}, ${(meanA / 255).toFixed(2)})`);
console.log(`Dominant: ${toHex(dominant[0], dominant[1], dominant[2])} rgba(${dominant[0]}, ${dominant[1]}, ${dominant[2]}, ${(dominant[3] / 255).toFixed(2)})`);
