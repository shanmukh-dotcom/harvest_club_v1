import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Sample 5 points down the vertical center of the button (x=1320)
for (let y = 28; y <= 60; y += 8) {
  const idx = (ref.width * y + 1320) << 2;
  console.log('y=' + y + ':', [ref.data[idx], ref.data[idx+1], ref.data[idx+2]]);
}
