import fs from 'fs';
import { PNG } from 'pngjs';

const out = PNG.sync.read(fs.readFileSync('out/home.png'));

let minX = out.width, maxX = 0, minY = out.height, maxY = 0;
let count = 0;
for (let y = 720; y < 1020; y++) {
  for (let x = 1000; x < 1500; x++) {
    const idx = (out.width * y + x) << 2;
    if (out.data[idx] < 20 && out.data[idx+1] > 15 && out.data[idx+1] < 45 && out.data[idx+2] > 35 && out.data[idx+2] < 70) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      count++;
    }
  }
}

console.log('Upcoming events card in out:', {
  minX, minY, maxX, maxY,
  w: maxX - minX + 1,
  h: maxY - minY + 1,
  count
});
