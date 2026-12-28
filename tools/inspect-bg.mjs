import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

for (let x = 150; x <= 650; x += 100) {
  const idx = (ref.width * 120 + x) << 2;
  console.log(`x=${x}, y=120:`, [ref.data[idx], ref.data[idx+1], ref.data[idx+2]]);
}
