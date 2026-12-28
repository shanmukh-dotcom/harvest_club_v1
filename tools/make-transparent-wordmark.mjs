import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/assets/wordmark@2x.png'));
const out = new PNG({ width: src.width, height: src.height });

let cleared = 0;
let soft = 0;

for (let i = 0; i < src.data.length; i += 4) {
  const r = src.data[i];
  const g = src.data[i + 1];
  const b = src.data[i + 2];
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  const lum = (r + g + b) / 3;

  // Keep original RGB, only fade near-white neutral background cleanly to alpha=0
  out.data[i] = r;
  out.data[i + 1] = g;
  out.data[i + 2] = b;

  if (lum >= 246 && chroma <= 12) {
    out.data[i + 3] = 0;
    cleared++;
  } else if (lum >= 225 && chroma <= 14) {
    const t = (246 - lum) / (246 - 225); // 0..1
    out.data[i + 3] = Math.round(Math.max(0, Math.min(1, t)) * 255);
    soft++;
  } else {
    out.data[i + 3] = 255;
  }
}

fs.writeFileSync('assets/wordmark@2x.png', PNG.sync.write(out));
console.log(`wordmark@2x.png transparentized: ${cleared} fully cleared, ${soft} feathered, corner rgba=${[out.data[0], out.data[1], out.data[2], out.data[3]]}`);
