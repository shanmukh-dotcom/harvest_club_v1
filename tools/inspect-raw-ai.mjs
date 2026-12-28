import fs from 'fs';
import { PNG } from 'pngjs';

const img = PNG.sync.read(fs.readFileSync('reference_raw/Harvest_AI__Shaping_Tomorrow.png'));

let minX = img.width, maxX = 0, minY = img.height, maxY = 0;
for (let y = 0; y < img.height; y++) {
  for (let x = 0; x < 600; x++) {
    const idx = (img.width * y + x) << 2;
    if (img.data[idx] < 240 || img.data[idx+1] < 240 || img.data[idx+2] < 240) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}
console.log('Left half non-white bounding box:', { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY });
