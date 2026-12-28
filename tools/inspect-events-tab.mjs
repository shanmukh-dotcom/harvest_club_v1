import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('out/crop-ref-events.png'));

// Check header tab in ref (y=0..45, x=0..200)
for (let y = 10; y < 40; y += 5) {
  for (let x = 15; x < 180; x += 30) {
    const idx = (ref.width * y + x) << 2;
    console.log(`x=${x}, y=${y}: rgb(${ref.data[idx]}, ${ref.data[idx+1]}, ${ref.data[idx+2]})`);
  }
}
