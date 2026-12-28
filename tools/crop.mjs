import fs from 'fs';
import { PNG } from 'pngjs';

// Usage: node tools/crop.mjs <img> x y w h scale out
const args = process.argv.slice(2);
if (args.length < 6) {
  console.error('Usage: node tools/crop.mjs <img> x y w h scale out');
  process.exit(1);
}

const [imgPath, xStr, yStr, wStr, hStr, scaleStr, outPath] = args;
const x = Math.max(0, parseInt(xStr, 10));
const y = Math.max(0, parseInt(yStr, 10));
const w = parseInt(wStr, 10);
const h = parseInt(hStr, 10);
const scale = parseFloat(scaleStr) || 1;

const srcBuf = fs.readFileSync(imgPath);
const srcPng = PNG.sync.read(srcBuf);

const cropW = Math.min(w, srcPng.width - x);
const cropH = Math.min(h, srcPng.height - y);

const dstW = Math.round(cropW * scale);
const dstH = Math.round(cropH * scale);
const dstPng = new PNG({ width: dstW, height: dstH });

for (let dy = 0; dy < dstH; dy++) {
  const sy = Math.min(srcPng.height - 1, y + Math.floor(dy / scale));
  for (let dx = 0; dx < dstW; dx++) {
    const sx = Math.min(srcPng.width - 1, x + Math.floor(dx / scale));
    const srcIdx = (srcPng.width * sy + sx) << 2;
    const dstIdx = (dstW * dy + dx) << 2;

    dstPng.data[dstIdx] = srcPng.data[srcIdx];
    dstPng.data[dstIdx + 1] = srcPng.data[srcIdx + 1];
    dstPng.data[dstIdx + 2] = srcPng.data[srcIdx + 2];
    dstPng.data[dstIdx + 3] = srcPng.data[srcIdx + 3];
  }
}

const outBuf = PNG.sync.write(dstPng);
fs.writeFileSync(outPath, outBuf);
console.log(`Cropped [${x}, ${y}, ${w}, ${h}] scaled ${scale}x to ${outPath} (${dstW}x${dstH})`);
