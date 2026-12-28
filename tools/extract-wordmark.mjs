import fs from 'fs';
import { PNG } from 'pngjs';

const png = PNG.sync.read(fs.readFileSync('reference/asset-wordmark.png'));

// Crop bounds: minX: 60, maxX: 1788, minY: 108, maxY: 793
const x1 = 60, y1 = 108;
const w = 1788 - 60 + 1; // 1729
const h = 793 - 108 + 1; // 686

const dst = new PNG({ width: w, height: h });

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const srcIdx = (png.width * (y1 + y) + (x1 + x)) << 2;
    const dstIdx = (w * y + x) << 2;
    const r = png.data[srcIdx];
    const g = png.data[srcIdx + 1];
    const b = png.data[srcIdx + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let a = 255;
    if (r > 250 && g > 250 && b > 250) {
      a = 0;
    } else if (r > 230 && g > 230 && b > 230) {
      a = Math.round(255 - ((lum - 230) / 25) * 255);
    }

    dst.data[dstIdx] = r;
    dst.data[dstIdx + 1] = g;
    dst.data[dstIdx + 2] = b;
    dst.data[dstIdx + 3] = a;
  }
}

if (!fs.existsSync('assets/images/home')) fs.mkdirSync('assets/images/home', { recursive: true });
fs.writeFileSync('assets/images/home/wordmark.png', PNG.sync.write(dst));
console.log('Saved assets/images/home/wordmark.png', w, 'x', h);
