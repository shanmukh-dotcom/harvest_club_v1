import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('out/crop-ref-events.png'));

// Header green tab:
// In crop (394x266), where are green pixels (r < 60, g > 80, b < 60)?
let greenPts = [];
// Date boxes: white pixels (r > 240, g > 240, b > 240)
let whiteBoxes = [];

for (let y = 0; y < ref.height; y++) {
  for (let x = 0; x < ref.width; x++) {
    const idx = (ref.width * y + x) << 2;
    const r = ref.data[idx], g = ref.data[idx+1], b = ref.data[idx+2];
    if (r < 70 && g > 80 && b < 70) {
      greenPts.push({ x, y });
    }
    if (r > 230 && g > 230 && b > 230 && x < 100) {
      whiteBoxes.push({ x, y });
    }
  }
}

console.log('Green tab in events ref crop:');
if (greenPts.length > 0) {
  const xs = greenPts.map(p => p.x);
  const ys = greenPts.map(p => p.y);
  console.log({ minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys), count: greenPts.length });
}

console.log('White date boxes in events ref crop:');
if (whiteBoxes.length > 0) {
  const xs = whiteBoxes.map(p => p.x);
  const ys = whiteBoxes.map(p => p.y);
  console.log({ minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys), count: whiteBoxes.length });
  // find unique y ranges for date boxes
  const ySet = new Set(whiteBoxes.map(p => p.y));
  console.log('Total y-levels with white in left 100px:', ySet.size);
}
