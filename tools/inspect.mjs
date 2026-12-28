import fs from 'fs';
import crypto from 'crypto';
import { PNG } from 'pngjs';

const imgPath = process.argv[2];
if (!imgPath) {
  console.error('Usage: node tools/inspect.mjs <image_path>');
  process.exit(1);
}

const buf = fs.readFileSync(imgPath);
const hash = crypto.createHash('sha256').update(buf).digest('hex');
const png = PNG.sync.read(buf);

console.log(`Image: ${imgPath}`);
console.log(`Dimensions: ${png.width}x${png.height}`);
console.log(`SHA256: ${hash}`);
