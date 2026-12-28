import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Presidency logo: search non-white in x=30..220, y=5..70
let pPts = [];
for (let y = 5; y < 70; y++) {
  for (let x = 30; x < 220; x++) {
    const idx = (ref.width * y + x) << 2;
    if (ref.data[idx] < 240 || ref.data[idx+1] < 240 || ref.data[idx+2] < 240) {
      pPts.push({ x, y });
    }
  }
}
const pxs = pPts.map(p => p.x);
const pys = pPts.map(p => p.y);
console.log('Presidency logo in ref:', {
  minX: Math.min(...pxs), minY: Math.min(...pys),
  maxX: Math.max(...pxs), maxY: Math.max(...pys),
  w: Math.max(...pxs) - Math.min(...pxs) + 1,
  h: Math.max(...pys) - Math.min(...pys) + 1
});

// Harvest logo: search non-white in x=220..500, y=5..70
let hPts = [];
for (let y = 5; y < 70; y++) {
  for (let x = 220; x < 500; x++) {
    const idx = (ref.width * y + x) << 2;
    if (ref.data[idx] < 240 || ref.data[idx+1] < 240 || ref.data[idx+2] < 240) {
      hPts.push({ x, y });
    }
  }
}
const hxs = hPts.map(p => p.x);
const hys = hPts.map(p => p.y);
console.log('Harvest logo in ref:', {
  minX: Math.min(...hxs), minY: Math.min(...hys),
  maxX: Math.max(...hxs), maxY: Math.max(...hys),
  w: Math.max(...hxs) - Math.min(...hxs) + 1,
  h: Math.max(...hys) - Math.min(...hys) + 1
});
