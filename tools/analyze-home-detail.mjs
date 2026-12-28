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

const home = readPng('reference/pages/home-1440x960.png');
const hlogos = readPng('reference/assets/header-logos@2x.png');

// header-logos@2x exact y rows for Presidency (4..405) and Harvest text (835..1197)
console.log('header-logos@2x Presidency logo:', bbox(hlogos, 0, 0, 415, 158, ([r,g,b]) => r < 230 || g < 230 || b < 230));
console.log('header-logos@2x Presidency crest+name (no tagline):');
for (let y = 0; y < 159; y++) {
  let n = 0;
  for (let x = 0; x <= 415; x++) { const [r,g,b] = px(hlogos, x, y); if (r < 220 || g < 220 || b < 220) n++; }
  if (y > 95 && y < 130) console.log(`  y=${y}: ${n}`);
}
console.log('header-logos@2x HARVEST mark (670..830):', bbox(hlogos, 670, 0, 830, 158, ([r,g,b]) => r < 230 || g < 230 || b < 230));
console.log('header-logos@2x HARVEST right side row density (830..1199):');
for (let y = 0; y < 159; y++) {
  let n = 0;
  for (let x = 830; x < 1200; x++) { const [r,g,b] = px(hlogos, x, y); if (r < 210 || g < 210 || b < 210) n++; }
  if (n === 0 || (y >= 40 && y <= 75) || y < 15 || y > 145) console.log(`  y=${y}: ${n}`);
}

// Header Presidency y breakdown on home
console.log('Home Presidency crest+name:', bbox(home, 35, 10, 260, 75, ([r,g,b]) => r < 210 || g < 210 || b < 210));
console.log('Home Presidency tagline:', bbox(home, 35, 76, 150, 115, ([r,g,b]) => r < 210 || g < 210 || b < 210));
console.log('Home header divider:', bbox(home, 250, 10, 275, 80, ([r,g,b]) => r < 210 || g < 210 || b < 210));
console.log('Home header divider x scan y=35..50:');
for (let x = 250; x < 285; x++) { const c = px(home, x, 42); if (c[0] < 235 || c[1] < 235 || c[2] < 235) console.log(`  x=${x}: ${hex(c)}`); }
console.log('Home header bottom hairline:');
for (let y = 65; y < 95; y++) {
  let n = 0;
  for (let x = 480; x < 1100; x++) { const [r,g,b] = px(home, x, y); if (r < 245 || g < 245 || b < 245) n++; }
  if (n > 200) console.log(`  y=${y}: ${n} non-245+ px, sample=${hex(px(home, 700, y))}`);
}

// Home nav underline exact y & color
console.log('Home nav underline exact:', bbox(home, 510, 52, 560, 62, ([r,g,b]) => g > r + 10));
console.log('Home nav underline color:', hex(px(home, 532, 57)));

// Hero divider line under INNOVATE. LEAD. IMPACT.
console.log('Hero line under tagline:', bbox(home, 110, 400, 600, 425, ([r,g,b]) => r < 210 || g < 210 || b < 210));

// Exact hero robot placement on home
console.log('Home robot area (x>=690, y<=555):', bbox(home, 690, 75, 1439, 555, ([r,g,b]) => r < 235 || g < 235 || b < 235));
// Find the blue circle inside hero-robot@2x.png vs home-1440x960.png
const robot = readPng('reference/assets/hero-robot@2x.png');
console.log('robot@2x:', robot.width, 'x', robot.height);
const rCircleHome = bbox(home, 800, 100, 1420, 555, ([r,g,b]) => b > r + 20 && r < 25 && g < 60 && b < 110);
const rCircleAsset = bbox(robot, 200, 50, 1430, 979, ([r,g,b]) => b > r + 20 && r < 25 && g < 60 && b < 110);
console.log('Robot dark blue circle in home:', rCircleHome);
console.log('Robot dark blue circle in robot@2x:', rCircleAsset);
if (rCircleHome && rCircleAsset) {
  const scale = rCircleHome.w / rCircleAsset.w;
  const rx = rCircleHome.x - rCircleAsset.x * scale;
  const ry = rCircleHome.y - rCircleAsset.y * scale;
  console.log(`Robot placement implied: scale=${scale.toFixed(4)}, left=${rx.toFixed(1)}, top=${ry.toFixed(1)}, w=${(robot.width*scale).toFixed(1)}, h=${(robot.height*scale).toFixed(1)}`);
}

// Exact wordmark placement
const wm = readPng('reference/assets/wordmark@2x.png');
const hHome = bbox(home, 110, 150, 680, 300, ([r,g,b]) => g > r + 15 && g < 90 && b < 35);
const hAsset = bbox(wm, 0, 0, wm.width - 1, 270, ([r,g,b]) => g > r + 15 && g < 90 && b < 35);
console.log('HARVEST big letters in home:', hHome);
console.log('HARVEST big letters in wordmark@2x:', hAsset);
if (hHome && hAsset) {
  const scale = hHome.w / hAsset.w;
  const wx = hHome.x - hAsset.x * scale;
  const wy = hHome.y - hAsset.y * scale;
  console.log(`Wordmark placement implied: scale=${scale.toFixed(4)}, left=${wx.toFixed(1)}, top=${wy.toFixed(1)}, w=${(wm.width*scale).toFixed(1)}, h=${(wm.height*scale).toFixed(1)}`);
}

// Exact card circle boxes (restrict y to 705..768)
for (let ci = 0; ci < 4; ci++) {
  const cx0 = 303 + ci * 171.5 | 0;
  const circ = bbox(home, cx0, 705, cx0 + 156, 775, ([r,g,b]) => g > r + 30 && g > 70 && b < 50);
  const title = bbox(home, cx0 + 10, 776, cx0 + 146, 810, ([r,g,b]) => g > r + 10 && g < 130);
  const desc = bbox(home, cx0 + 10, 815, cx0 + 146, 900, ([r,g,b]) => r < 140 && g < 140 && b < 140);
  console.log(`Card ${ci+1}: circle=`, circ, 'title=', title, 'desc=', desc);
}
// Card border color scan around x=303, y=750
for (let x = 298; x < 310; x++) console.log(`Card1 left edge x=${x}: ${hex(px(home, x, 750))}`);

// Upcoming Events details
console.log('Events header VIEW ALL:', bbox(home, 1245, 698, 1348, 720, ([r,g,b]) => r > 180 && g > 180 && b > 180));
console.log('Events green tab shape at y=693,705,715,723:');
for (const y of [693, 700, 710, 720, 724]) {
  let maxX = 0;
  for (let x = 1190; x < 1260; x++) { const [r,g,b] = px(home, x, y); if (g > r + 18 && g > 60) maxX = x; }
  console.log(`  y=${y}: rightX=${maxX}`);
}
// Date badges inside Upcoming Events
for (let ei = 0; ei < 3; ei++) {
  const y0 = 730 + ei * 62;
  const badge = bbox(home, 1002, y0, 1055, y0 + 58, ([r,g,b]) => r > 200 && g > 200 && b > 200);
  const arrow = bbox(home, 1295, y0, 1355, y0 + 58, ([r,g,b]) => r > 130 && g > 140 && b > 160);
  console.log(`Event ${ei+1}: badge=`, badge, 'arrow=', arrow);
}
// Pagination dots
console.log('Events pagination dots:', bbox(home, 1120, 915, 1240, 940, ([r,g,b]) => r > 140 && g > 140 && b > 140));
for (let x = 1135; x < 1235; x++) {
  const c = px(home, x, 926);
  if (c[0] > 100) process.stdout.write(`${x}:${hex(c)} `);
}
console.log('');
// Stats icon/column x centers
for (let i = 0; i < 5; i++) {
  const xs = [105, 359, 600, 860, 1108, 1362];
  const icon = bbox(home, xs[i] + 5, 580, xs[i] + 95, 655, ([r,g,b]) => g > b + 20 && r > 70);
  const text = bbox(home, icon ? icon.x2 + 5 : xs[i] + 40, 580, xs[i+1] - 5, 655, ([r,g,b]) => r > 120 || g > 120);
  console.log(`Stat ${i+1} (${xs[i]}..${xs[i+1]}): icon=`, icon, 'text=', text);
}
