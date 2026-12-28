import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Explore button: search dark green in x=120..370, y=520..585
let expPts = [];
for (let y = 520; y < 585; y++) {
  for (let x = 120; x < 370; x++) {
    const idx = (ref.width * y + x) << 2;
    // dark green button
    if (ref.data[idx] < 50 && ref.data[idx+1] > 30 && ref.data[idx+1] < 80 && ref.data[idx+2] < 50) {
      expPts.push({ x, y, r: ref.data[idx], g: ref.data[idx+1], b: ref.data[idx+2] });
    }
  }
}
const exs = expPts.map(p => p.x);
const eys = expPts.map(p => p.y);
console.log('Explore button in ref:', {
  minX: Math.min(...exs), minY: Math.min(...eys),
  maxX: Math.max(...exs), maxY: Math.max(...eys),
  w: Math.max(...exs) - Math.min(...exs) + 1,
  h: Math.max(...eys) - Math.min(...eys) + 1
});
console.log('Explore button color sample:', expPts[Math.floor(expPts.length / 2)]);

// Watch button: search dark border in x=370..580, y=520..585
let watchPts = [];
for (let y = 520; y < 585; y++) {
  for (let x = 370; x < 580; x++) {
    const idx = (ref.width * y + x) << 2;
    // border or text
    if (ref.data[idx] < 60 && ref.data[idx+1] < 70 && ref.data[idx+2] < 70) {
      watchPts.push({ x, y, r: ref.data[idx], g: ref.data[idx+1], b: ref.data[idx+2] });
    }
  }
}
const wxs = watchPts.map(p => p.x);
const wys = watchPts.map(p => p.y);
console.log('Watch button in ref:', {
  minX: Math.min(...wxs), minY: Math.min(...wys),
  maxX: Math.max(...wxs), maxY: Math.max(...wys),
  w: Math.max(...wxs) - Math.min(...wxs) + 1,
  h: Math.max(...wys) - Math.min(...wys) + 1
});
