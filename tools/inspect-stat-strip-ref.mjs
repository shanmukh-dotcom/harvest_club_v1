import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Check horizontal line of stat strip at x=500 for y=710..725
for (let y = 710; y <= 725; y++) {
  const idx = (ref.width * y + 500) << 2;
  console.log('y=' + y + ':', [ref.data[idx], ref.data[idx+1], ref.data[idx+2]]);
}
