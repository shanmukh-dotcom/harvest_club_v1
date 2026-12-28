import fs from 'node:fs';
import { PNG } from 'pngjs';

function readPng(p) { return PNG.sync.read(fs.readFileSync(p)); }
function px(png, x, y) { const i = (y * png.width + x) * 4; return [png.data[i], png.data[i+1], png.data[i+2], png.data[i+3]]; }
function hex([r, g, b]) { return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); }
function bbox(png, x0, y0, x1, y1, pred) {
  let minX = x1, maxX = x0, minY = y1, maxY = y0, n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (pred(px(png, x, y), x, y)) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; n++; }
  }
  return n ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, x2: maxX, y2: maxY } : null;
}

const img = readPng('reference/pages/about-1440x960.png');
console.log(`about: ${img.width}x${img.height}`);

// Mission & Vision dark band
const mv = bbox(img, 0, 480, 1095, 620, ([r,g,b]) => b > r + 10 && r < 30 && g < 55 && b < 100);
console.log('Mission & Vision band:', mv, 'fill:', hex(px(img, 500, 540)), hex(px(img, 800, 540)));

// Mission left leaves
console.log('Mission left leaves (x=0..100):', bbox(img, 0, 485, 110, 610, ([r,g,b]) => g > r + 20 && g > 55 && b < 60));

// Quote card (right of Mission/What We Do)
const qc = bbox(img, 1080, 485, 1439, 860, ([r,g,b]) => r < 100 && g < 100 && b < 100);
console.log('Quote card:', qc);
// Tighten quote card corners
for (const y of [490, 493, 495, 497, 842, 845, 847, 850]) {
  let hits = 0, minX = 1440, maxX = 0;
  for (let x = 1085; x < 1430; x++) {
    const [r,g,b] = px(img, x, y);
    if (r < 230 || g < 230 || b < 230) { hits++; if (x < minX) minX = x; if (x > maxX) maxX = x; }
  }
  console.log(`  quote y=${y}: hits=${hits} x=${minX}..${maxX}`);
}

// Stats band at bottom of About
const sb = bbox(img, 0, 845, 1439, 959, ([r,g,b]) => b > r + 15 && r < 30 && g < 55 && b < 100);
console.log('Stats band:', sb, 'fill:', hex(px(img, 500, 900)));
// Stats right leaf decoration
console.log('Stats right leaf (x=1250..1439):', bbox(img, 1250, 850, 1439, 959, ([r,g,b]) => g > r + 25 && g > 60 && b < 60));

// Curved rover & drone hero photo
const heroPhoto = bbox(img, 800, 65, 1439, 500, ([r,g,b]) => r < 235 || g < 235 || b < 235);
console.log('Hero right graphic bbox (incl. arc):', heroPhoto);
// Find inner curved photo left edge at y=280
for (let x = 800; x < 960; x += 2) {
  const c = px(img, x, 280);
  if (c[0] < 220 && c[1] < 220 && c[2] < 220) { console.log(`  photo dark edge at y=280: x=${x}, color=${hex(c)}`); break; }
}
// Scan outer thin green/grey arcs at y=280
let arcPts = [];
for (let x = 760; x < 920; x++) {
  const [r,g,b] = px(img, x, 280);
  if (r < 220 || g < 220 || b < 220) arcPts.push(x);
}
console.log('  arc/photo x at y=280:', arcPts.slice(0, 15));

// Hexagon pillars in middle (x=590..770, y=80..480)
console.log('Pillar column bbox:', bbox(img, 600, 80, 770, 480, ([r,g,b]) => r < 180 || g < 180 || b < 180));
for (const yc of [130, 220, 305, 390]) {
  const hb = bbox(img, 600, yc - 40, 700, yc + 40, ([r,g,b]) => r < 200 || g < 200 || b < 200);
  console.log(`  hex near y=${yc}:`, hb);
}

// Breadcrumb
console.log('Breadcrumb:', bbox(img, 95, 78, 220, 108, ([r,g,b]) => r < 200 || g < 200 || b < 200));

// Headline + left column
console.log('ABOUT HARVEST eyebrow:', bbox(img, 100, 115, 320, 145, ([r,g,b]) => r < 180 || g < 180 || b < 180));
console.log('Headline INNOVATION ROOTED:', bbox(img, 100, 145, 580, 305, ([r,g,b]) => r < 120 || g < 120 || b < 120));
console.log('DISCOVER OUR JOURNEY btn:', bbox(img, 100, 425, 380, 480, ([r,g,b]) => g > r + 15 || r < 200));

// What We Do 4 cards
console.log('What We Do intro:', bbox(img, 100, 605, 310, 845, ([r,g,b]) => r < 160 || g < 160 || b < 160));
for (let i = 0; i < 4; i++) {
  const x0 = 315 + i * 192;
  const card = bbox(img, x0, 610, x0 + 185, 845, ([r,g,b]) => r < 235 || g < 235 || b < 235);
  console.log(`WWD Card ${i+1}:`, card);
}
// Border scan around card 1 top/left
for (let x = 310; x < 332; x++) {
  const c = px(img, x, 720);
  if (c[0] < 245) console.log(`  WWD1 left x=${x}: ${hex(c)}`);
}
for (let y = 620; y < 650; y++) {
  const c = px(img, 400, y);
  if (c[0] < 245) console.log(`  WWD1 top y=${y}: ${hex(c)}`);
}
console.log('IDEAS GROW HERE top-right of WWD:', bbox(img, 930, 602, 1085, 630, ([r,g,b]) => r < 200 || g < 200 || b < 200));

// Mission & Vision divider
for (let x = 560; x < 620; x++) {
  const [r,g,b] = px(img, x, 545);
  if (r > 70 && g > 80 && b > 100) console.log(`  MV divider x=${x}: ${hex([r,g,b])}`);
}
// Stats band dividers
const sDiv = [];
for (let x = 100; x < 1350; x++) {
  let hits = 0;
  for (let y = 870; y < 935; y++) { const [r,g,b] = px(img, x, y); if (r > 70 && g > 80 && b > 100) hits++; }
  if (hits > 35) sDiv.push(x);
}
console.log('About stats dividers x:', sDiv);

// Header height check
console.log('About header divider:', bbox(img, 210, 10, 240, 75, ([r,g,b]) => r < 200 || g < 200 || b < 200));
console.log('About header bottom:', bbox(img, 400, 65, 1100, 82, ([r,g,b]) => r < 245 || g < 245 || b < 245));
