import fs from 'fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const img1 = PNG.sync.read(fs.readFileSync('out/crop-ref-robot.png'));
const img2 = PNG.sync.read(fs.readFileSync('out/crop-out-robot.png'));
const diff = new PNG({ width: img1.width, height: img1.height });

const mismatched = pixelmatch(img1.data, img2.data, diff.data, img1.width, img1.height, { threshold: 0.1 });
const total = img1.width * img1.height;
console.log('Mismatched pixels in robot crop:', mismatched, '/', total, (mismatched / total * 100).toFixed(2) + '%');
fs.writeFileSync('out/crop-diff-robot.png', PNG.sync.write(diff));
