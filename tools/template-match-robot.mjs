import fs from 'fs';
import { PNG } from 'pngjs';

const robotPng = PNG.sync.read(fs.readFileSync('reference/asset-hero-robot.png'));
const homePng = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

console.log(`Robot asset: ${robotPng.width}x${robotPng.height}`);
console.log(`Home page:   ${homePng.width}x${homePng.height}`);

// Select a distinctive non-white high-contrast patch from robotPng
// Center of robot visor / head: around [700, 350], patch size 60x60
const patchSrcX = 700;
const patchSrcY = 320;
const patchW = 80;
const patchH = 80;

// Search scales
let bestScore = Infinity;
let bestScale = 1;
let bestX = 0;
let bestY = 0;

for (let s = 0.50; s <= 0.65; s += 0.005) {
  const scaledPatchW = Math.round(patchW * s);
  const scaledPatchH = Math.round(patchH * s);

  // Extract scaled patch
  const patch = [];
  for (let py = 0; py < scaledPatchH; py++) {
    const row = [];
    for (let px = 0; px < scaledPatchW; px++) {
      const sx = patchSrcX + Math.floor(px / s);
      const sy = patchSrcY + Math.floor(py / s);
      const idx = (robotPng.width * sy + sx) << 2;
      row.push([robotPng.data[idx], robotPng.data[idx + 1], robotPng.data[idx + 2]]);
    }
    patch.push(row);
  }

  // Search in homePng region x: 1000..1300, y: 150..350
  for (let hy = 180; hy < 320; hy += 2) {
    for (let hx = 1050; hx < 1250; hx += 2) {
      let diff = 0;
      for (let py = 0; py < scaledPatchH; py += 2) {
        for (let px = 0; px < scaledPatchW; px += 2) {
          const hidx = (homePng.width * (hy + py) + (hx + px)) << 2;
          const [r, g, b] = patch[py][px];
          diff += Math.abs(homePng.data[hidx] - r)
                + Math.abs(homePng.data[hidx + 1] - g)
                + Math.abs(homePng.data[hidx + 2] - b);
        }
      }
      if (diff < bestScore) {
        bestScore = diff;
        bestScale = s;
        // Calculate the top-left of the entire robot asset
        bestX = hx - Math.round(patchSrcX * s);
        bestY = hy - Math.round(patchSrcY * s);
      }
    }
  }
}

console.log(`Coarse match: scale=${bestScale.toFixed(3)}, origin [x=${bestX}, y=${bestY}] (score=${bestScore})`);

// Fine search around bestScale and bestX, bestY
let fineScore = Infinity;
let fineScale = bestScale;
let fineX = bestX;
let fineY = bestY;

for (let s = bestScale - 0.01; s <= bestScale + 0.01; s += 0.001) {
  const scaledPatchW = Math.round(patchW * s);
  const scaledPatchH = Math.round(patchH * s);

  const patch = [];
  for (let py = 0; py < scaledPatchH; py++) {
    const row = [];
    for (let px = 0; px < scaledPatchW; px++) {
      const sx = patchSrcX + Math.floor(px / s);
      const sy = patchSrcY + Math.floor(py / s);
      const idx = (robotPng.width * sy + sx) << 2;
      row.push([robotPng.data[idx], robotPng.data[idx + 1], robotPng.data[idx + 2]]);
    }
    patch.push(row);
  }

  for (let hy = bestY + Math.round(patchSrcY * s) - 4; hy <= bestY + Math.round(patchSrcY * s) + 4; hy++) {
    for (let hx = bestX + Math.round(patchSrcX * s) - 4; hx <= bestX + Math.round(patchSrcX * s) + 4; hx++) {
      let diff = 0;
      for (let py = 0; py < scaledPatchH; py++) {
        for (let px = 0; px < scaledPatchW; px++) {
          const hidx = (homePng.width * (hy + py) + (hx + px)) << 2;
          const [r, g, b] = patch[py][px];
          diff += Math.abs(homePng.data[hidx] - r)
                + Math.abs(homePng.data[hidx + 1] - g)
                + Math.abs(homePng.data[hidx + 2] - b);
        }
      }
      if (diff < fineScore) {
        fineScore = diff;
        fineScale = s;
        fineX = hx - Math.round(patchSrcX * s);
        fineY = hy - Math.round(patchSrcY * s);
      }
    }
  }
}

const renderedW = Math.round(robotPng.width * fineScale);
const renderedH = Math.round(robotPng.height * fineScale);

console.log(`\n========================================`);
console.log(`TEMPLATE MATCH RESULT FOR HERO ROBOT:`);
console.log(`========================================`);
console.log(`Exact Scale:    ${fineScale.toFixed(4)}`);
console.log(`Rendered Size:  ${renderedW}px x ${renderedH}px`);
console.log(`Offset (Top-Left): x=${fineX}px, y=${fineY}px`);
console.log(`Right Edge:     ${fineX + renderedW}px (Page width: 1536px)`);
console.log(`Bottom Edge:    ${fineY + renderedH}px`);
console.log(`========================================\n`);

// Save cropped/scaled asset into assets/images/home/
if (!fs.existsSync('assets/images/home')) fs.mkdirSync('assets/images/home', { recursive: true });
fs.copyFileSync('reference/asset-hero-robot.png', 'assets/images/home/robot-hero.png');
console.log('Copied reference/asset-hero-robot.png to assets/images/home/robot-hero.png');
