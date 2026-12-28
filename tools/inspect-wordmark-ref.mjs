import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Search non-white in x=100..750, y=150..450
let wPts = [];
for (let y = 150; y < 450; y++) {
  for (let x = 100; x < 750; x++) {
    const idx = (ref.width * y + x) << 2;
    if (ref.data[idx] < 245 || ref.data[idx+1] < 245 || ref.data[idx+2] < 245) {
      wPts.push({ x, y });
    }
  }
}

const xs = wPts.map(p => p.x);
const ys = wPts.map(p => p.y);
console.log('Wordmark in reference/page-home.png:');
console.log({
  minX: Math.min(...xs), minY: Math.min(...ys),
  maxX: Math.max(...xs), maxY: Math.max(...ys),
  w: Math.max(...xs) - Math.min(...xs) + 1,
  h: Math.max(...ys) - Math.min(...ys) + 1
});
