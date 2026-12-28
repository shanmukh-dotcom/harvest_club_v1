import fs from 'fs';
import { PNG } from 'pngjs';

const diff = PNG.sync.read(fs.readFileSync('out/home-diff.png'));

// Find distribution of diff pixels by Y bands (each 100px)
for (let y0 = 0; y0 < 1024; y0 += 100) {
  let count = 0;
  for (let y = y0; y < Math.min(y0 + 100, 1024); y++) {
    for (let x = 0; x < 1536; x++) {
      const idx = (diff.width * y + x) << 2;
      // pixelmatch marks mismatched pixels in red (r=255, g=0, b=0 or similar)
      if (diff.data[idx] > 200 && diff.data[idx+1] < 50) {
        count++;
      }
    }
  }
  console.log(`y=${y0}..${y0+100}: ${count} diff pixels`);
}
