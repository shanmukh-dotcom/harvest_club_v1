import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Check KNOW MORE button: x=105..260, y=945..995
let bPts = [];
for (let y = 945; y < 995; y++) {
  for (let x = 105; x < 260; x++) {
    const idx = (ref.width * y + x) << 2;
    if (ref.data[idx] < 100 && ref.data[idx+1] < 100 && ref.data[idx+2] < 100) {
      bPts.push({ x, y, r: ref.data[idx], g: ref.data[idx+1], b: ref.data[idx+2] });
    }
  }
}
const xs = bPts.map(p => p.x);
const ys = bPts.map(p => p.y);
console.log('KNOW MORE button bounds in ref:', {
  minX: Math.min(...xs), minY: Math.min(...ys),
  maxX: Math.max(...xs), maxY: Math.max(...ys),
  w: Math.max(...xs) - Math.min(...xs) + 1,
  h: Math.max(...ys) - Math.min(...ys) + 1
});
