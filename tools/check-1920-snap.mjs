import fs from 'fs';
import { PNG } from 'pngjs';

const img = PNG.sync.read(fs.readFileSync('out/index.png'));
console.log('Image dimensions:', img.width, 'x', img.height);

for (const x of [50, 500, 1000, 1500, 1850]) {
  const idx = (img.width * 10 + x) << 2;
  console.log(`x=${x}, y=10: rgb(${img.data[idx]}, ${img.data[idx+1]}, ${img.data[idx+2]})`);
}

for (const x of [50, 500, 1000, 1500, 1850]) {
  const idx = (img.width * 71 + x) << 2;
  console.log(`x=${x}, y=71: rgb(${img.data[idx]}, ${img.data[idx+1]}, ${img.data[idx+2]})`);
}
