import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { ssim } from 'ssim.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node tools/compare.mjs <page>');
  process.exit(1);
}

const pageName = args[0].replace(/\.html$/, '');
const refPath = path.join(rootDir, 'reference', `page-${pageName}.png`);
const snapPath = path.join(rootDir, 'out', `${pageName}.png`);

if (!fs.existsSync(refPath)) {
  console.error(`Reference not found: ${refPath}`);
  process.exit(1);
}
if (!fs.existsSync(snapPath)) {
  console.error(`Snapshot not found: ${snapPath}. Run 'node tools/snap.mjs ${pageName}' first.`);
  process.exit(1);
}

const refPng = PNG.sync.read(fs.readFileSync(refPath));
const snapPng = PNG.sync.read(fs.readFileSync(snapPath));

const width = 1536;
const height = 1024;

if (refPng.width !== width || refPng.height !== height || snapPng.width !== width || snapPng.height !== height) {
  console.error(`Dimension mismatch! Ref: ${refPng.width}x${refPng.height}, Snap: ${snapPng.width}x${snapPng.height}`);
  process.exit(1);
}

const outDir = path.join(rootDir, 'out');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

// 1. Side-by-side (3072x1024)
const sidePng = new PNG({ width: width * 2, height: height });
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const srcIdx = (width * y + x) << 2;
    // Left: Reference
    const leftIdx = (width * 2 * y + x) << 2;
    sidePng.data[leftIdx] = refPng.data[srcIdx];
    sidePng.data[leftIdx + 1] = refPng.data[srcIdx + 1];
    sidePng.data[leftIdx + 2] = refPng.data[srcIdx + 2];
    sidePng.data[leftIdx + 3] = refPng.data[srcIdx + 3];

    // Right: Snapshot
    const rightIdx = (width * 2 * y + (width + x)) << 2;
    sidePng.data[rightIdx] = snapPng.data[srcIdx];
    sidePng.data[rightIdx + 1] = snapPng.data[srcIdx + 1];
    sidePng.data[rightIdx + 2] = snapPng.data[srcIdx + 2];
    sidePng.data[rightIdx + 3] = snapPng.data[srcIdx + 3];
  }
}
fs.writeFileSync(path.join(outDir, `${pageName}-side.png`), PNG.sync.write(sidePng));

// 2. 50% Overlay
const overlayPng = new PNG({ width, height });
for (let i = 0; i < refPng.data.length; i += 4) {
  overlayPng.data[i] = Math.round((refPng.data[i] + snapPng.data[i]) / 2);
  overlayPng.data[i + 1] = Math.round((refPng.data[i + 1] + snapPng.data[i + 1]) / 2);
  overlayPng.data[i + 2] = Math.round((refPng.data[i + 2] + snapPng.data[i + 2]) / 2);
  overlayPng.data[i + 3] = 255;
}
fs.writeFileSync(path.join(outDir, `${pageName}-overlay.png`), PNG.sync.write(overlayPng));

// 3. Diff heatmap (Pixelmatch)
const diffPng = new PNG({ width, height });
const numDiffPixels = pixelmatch(refPng.data, snapPng.data, diffPng.data, width, height, {
  threshold: 0.1,
  includeAA: false,
  diffColor: [255, 0, 80],
  diffColorAlt: [0, 180, 255],
});
fs.writeFileSync(path.join(outDir, `${pageName}-diff.png`), PNG.sync.write(diffPng));

// 4. SSIM calculation
const ssimRes = ssim(
  { data: refPng.data, width, height },
  { data: snapPng.data, width, height }
);

const totalPixels = width * height;
const diffPct = ((numDiffPixels / totalPixels) * 100).toFixed(2);

console.log(`\n========================================`);
console.log(`COMPARISON REPORT: ${pageName}`);
console.log(`========================================`);
console.log(`Total Pixels:      ${totalPixels}`);
console.log(`Mismatched Pixels: ${numDiffPixels} (${diffPct}%)`);
console.log(`Overall SSIM:      ${ssimRes.mssim.toFixed(4)}`);
console.log(`Outputs generated:`);
console.log(`  - Side-by-side: out/${pageName}-side.png`);
console.log(`  - 50% Overlay:  out/${pageName}-overlay.png`);
console.log(`  - Difference:   out/${pageName}-diff.png`);

// 5. Region audit if spec/<page>.regions.json exists
const regionsFile = path.join(rootDir, 'spec', `${pageName}.regions.json`);
if (fs.existsSync(regionsFile)) {
  const regions = JSON.parse(fs.readFileSync(regionsFile, 'utf8'));
  console.log(`\nRegion Breakdown (${regions.length} regions):`);
  console.log(`Name                           Rect [x, y, w, h]       SSIM    MAE     Masked`);
  console.log(`-------------------------------------------------------------------------------`);

  for (const reg of regions) {
    const rx = Math.max(0, reg.rect[0]);
    const ry = Math.max(0, reg.rect[1]);
    const rw = Math.min(width - rx, reg.rect[2]);
    const rh = Math.min(height - ry, reg.rect[3]);

    const rData1 = new Uint8ClampedArray(rw * rh * 4);
    const rData2 = new Uint8ClampedArray(rw * rh * 4);
    let absDiffSum = 0;

    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        const fullIdx = (width * (ry + dy) + (rx + dx)) << 2;
        const regIdx = (rw * dy + dx) << 2;
        rData1[regIdx] = refPng.data[fullIdx];
        rData1[regIdx + 1] = refPng.data[fullIdx + 1];
        rData1[regIdx + 2] = refPng.data[fullIdx + 2];
        rData1[regIdx + 3] = refPng.data[fullIdx + 3];

        rData2[regIdx] = snapPng.data[fullIdx];
        rData2[regIdx + 1] = snapPng.data[fullIdx + 1];
        rData2[regIdx + 2] = snapPng.data[fullIdx + 2];
        rData2[regIdx + 3] = snapPng.data[fullIdx + 3];

        absDiffSum += Math.abs(refPng.data[fullIdx] - snapPng.data[fullIdx])
                    + Math.abs(refPng.data[fullIdx + 1] - snapPng.data[fullIdx + 1])
                    + Math.abs(refPng.data[fullIdx + 2] - snapPng.data[fullIdx + 2]);
      }
    }

    const regSSIM = ssim({ data: rData1, width: rw, height: rh }, { data: rData2, width: rw, height: rh }).mssim;
    const mae = (absDiffSum / (rw * rh * 3)).toFixed(2);
    const rectStr = `[${rx}, ${ry}, ${rw}, ${rh}]`.padEnd(23);
    const nameStr = reg.name.padEnd(30);

    console.log(`${nameStr} ${rectStr} ${regSSIM.toFixed(3)}   ${mae.padStart(6)}   ${reg.mask ? 'YES' : 'NO'}`);
  }
}
console.log(`========================================\n`);
