import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('out/crop-ref-events.png'));

// Scan date box 1: x=10..70, y=40..100 for non-white pixels
let textPts = [];
for (let y = 40; y < 100; y++) {
  for (let x = 10; x < 70; x++) {
    const idx = (ref.width * y + x) << 2;
    const r = ref.data[idx], g = ref.data[idx+1], b = ref.data[idx+2];
    if (r < 150) {
      textPts.push({ x, y, r, g, b });
    }
  }
}
console.log('Date box text points:', textPts.length, textPts[0]);
