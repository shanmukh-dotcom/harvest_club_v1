import fs from 'fs';
import { PNG } from 'pngjs';

const home = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const asset = PNG.sync.read(fs.readFileSync('reference/asset-hero-robot.png'));

function findHarvestChest(img, x1, y1, x2, y2) {
  let pts = [];
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) {
      const idx = (img.width * y + x) << 2;
      if (img.data[idx] > 100 && img.data[idx] < 200 && img.data[idx+1] > 180 && img.data[idx+2] < 90) {
        pts.push({ x, y });
      }
    }
  }
  return pts.length;
}

console.log('Home chest points:');
for (let y = 600; y < 900; y += 50) {
  console.log('y=' + y + ':', findHarvestChest(home, 1100, y, 1400, y + 50));
}

console.log('Asset chest points:');
for (let y = 600; y < 1000; y += 50) {
  console.log('y=' + y + ':', findHarvestChest(asset, 700, y, 1100, y + 50));
}
