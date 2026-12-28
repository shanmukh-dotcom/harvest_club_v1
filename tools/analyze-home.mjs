import fs from 'node:fs';
import { PNG } from 'pngjs';

function readPng(p) {
  return PNG.sync.read(fs.readFileSync(p));
}
function px(png, x, y) {
  const i = (y * png.width + x) * 4;
  return [png.data[i], png.data[i+1], png.data[i+2], png.data[i+3]];
}
function hex([r, g, b]) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}
function isDark([r, g, b], thr = 120) {
  return (r + g + b) / 3 < thr;
}
function isNotWhite([r, g, b], thr = 242) {
  return r < thr || g < thr || b < thr;
}

const home = readPng('reference/pages/home-1440x960.png');
console.log(`home: ${home.width}x${home.height}`);

// 1. Sample background color
console.log('bg samples:', hex(px(home, 10, 10)), hex(px(home, 500, 100)), hex(px(home, 500, 700)), hex(px(home, 10, 950)));

// 2. Find dark navy stats band bounding box
let sMinX = 1440, sMaxX = 0, sMinY = 960, sMaxY = 0;
for (let y = 500; y < 700; y++) {
  let darkCount = 0;
  for (let x = 0; x < 1440; x++) {
    const [r, g, b] = px(home, x, y);
    if (b > r + 15 && r < 40 && g < 55 && b < 100) darkCount++;
  }
  if (darkCount > 800) {
    if (y < sMinY) sMinY = y;
    if (y > sMaxY) sMaxY = y;
  }
}
const sMidY = Math.floor((sMinY + sMaxY) / 2);
for (let x = 0; x < 1440; x++) {
  const [r, g, b] = px(home, x, sMidY);
  if (b > r + 15 && r < 40 && g < 55 && b < 100) {
    if (x < sMinX) sMinX = x;
    if (x > sMaxX) sMaxX = x;
  }
}
// Refine exact top/bottom at x=720
let sTop = sMinY, sBot = sMaxY;
console.log(`Stats band: x=${sMinX}..${sMaxX} (w=${sMaxX-sMinX+1}), y=${sTop}..${sBot} (h=${sBot-sTop+1})`);
console.log('Stats band fill:', hex(px(home, 300, sTop + 10)), hex(px(home, 720, sTop + 10)), hex(px(home, 1100, sBot - 10)));

// Stats band dividers (vertical light lines inside band)
const dividers = [];
for (let x = sMinX + 50; x < sMaxX - 50; x++) {
  let bright = 0;
  for (let y = sTop + 20; y < sBot - 20; y++) {
    const [r, g, b] = px(home, x, y);
    if (r > 70 && g > 80 && b > 100) bright++;
  }
  if (bright > (sBot - sTop) * 0.5) dividers.push(x);
}
console.log('Stats dividers x:', dividers);

// 3. Header row scan
function bbox(x0, y0, x1, y1, pred) {
  let minX = x1, maxX = x0, minY = y1, maxY = y0, count = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (pred(px(home, x, y), x, y)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
      }
    }
  }
  return count ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, x2: maxX, y2: maxY } : null;
}

console.log('Header Presidency logo:', bbox(25, 0, 260, 115, c => isNotWhite(c, 225)));
console.log('Header vertical divider:', bbox(245, 10, 275, 80, c => isDark(c, 180)));
console.log('Header HARVEST logo:', bbox(270, 5, 490, 90, c => isNotWhite(c, 225)));
console.log('Header JOIN HARVEST btn:', bbox(1140, 10, 1340, 80, ([r,g,b]) => g > r + 15 && g < 110 && b < 40));
console.log('Header hamburger:', bbox(1345, 10, 1410, 80, c => isDark(c, 120)));

// Join harvest button exact fill gradient
const jb = bbox(1140, 10, 1340, 80, ([r,g,b]) => g > r + 15 && g < 110 && b < 40);
if (jb) {
  console.log('Header btn color L/M/R:', hex(px(home, jb.x + 12, jb.y + 8)), hex(px(home, jb.x + jb.w/2 | 0, jb.y + 8)), hex(px(home, jb.x2 - 12, jb.y + 8)));
}

// Nav items scan y=20..70, x=500..1130
console.log('Nav underline:', bbox(500, 45, 580, 68, ([r,g,b]) => g > r + 15 && g > 80 && b < 100));
let inWord = false, words = [], wx = 0;
for (let x = 490; x <= 1140; x++) {
  let hit = false;
  for (let y = 30; y <= 55; y++) if (isDark(px(home, x, y), 180)) { hit = true; break; }
  if (hit && !inWord) { inWord = true; wx = x; }
  else if (!hit && inWord) {
    // Check gap length
    let gap = 0;
    while (x + gap <= 1140) {
      let gh = false;
      for (let y = 30; y <= 55; y++) if (isDark(px(home, x + gap, y), 180)) { gh = true; break; }
      if (gh) break;
      gap++;
    }
    if (gap > 10) {
      words.push(bbox(wx, 28, x - 1, 56, c => isDark(c, 180)));
      inWord = false;
    }
  }
}
console.log('Nav links (approx):', words);

// 4. Hero left buttons
const expBtn = bbox(100, 460, 360, 560, ([r,g,b]) => g > r + 15 && g < 110 && b < 45);
console.log('EXPLORE HARVEST btn:', expBtn);
if (expBtn) {
  console.log('EXPLORE btn color L/M/R:', hex(px(home, expBtn.x + 12, expBtn.y + 8)), hex(px(home, expBtn.x + expBtn.w/2 | 0, expBtn.y + 8)), hex(px(home, expBtn.x2 - 12, expBtn.y + 8)));
}
const watchBtn = bbox(345, 480, 545, 550, ([r,g,b]) => r < 235 || g < 235 || b < 235);
// Find border of watch intro button
let wt = 0, wb = 0, wl = 0, wr = 0;
for (let y = 485; y < 515; y++) {
  let hits = 0;
  for (let x = 365; x < 525; x++) if (isDark(px(home, x, y), 200)) hits++;
  if (hits > 100) { wt = y; break; }
}
for (let y = 550; y > 520; y--) {
  let hits = 0;
  for (let x = 365; x < 525; x++) if (isDark(px(home, x, y), 200)) hits++;
  if (hits > 100) { wb = y; break; }
}
for (let x = 345; x < 380; x++) {
  let hits = 0;
  for (let y = wt + 5; y < wb - 5; y++) if (isDark(px(home, x, y), 200)) hits++;
  if (hits > 20) { wl = x; break; }
}
for (let x = 550; x > 515; x--) {
  let hits = 0;
  for (let y = wt + 5; y < wb - 5; y++) if (isDark(px(home, x, y), 200)) hits++;
  if (hits > 20) { wr = x; break; }
}
console.log(`WATCH INTRO btn: x=${wl}..${wr} (w=${wr-wl+1}), y=${wt}..${wb} (h=${wb-wt+1}), border=${hex(px(home, wl+30, wt))}`);

// 5. Left rail
console.log('Rail label FOLLOW HARVEST:', bbox(40, 140, 75, 300, c => isDark(c, 200)));
console.log('Rail vertical line:', bbox(50, 300, 68, 370, c => isDark(c, 200)));
console.log('Rail IG:', bbox(38, 360, 75, 400, c => isDark(c, 160)));
console.log('Rail IN:', bbox(38, 408, 75, 448, c => isDark(c, 160)));
console.log('Rail YT:', bbox(38, 456, 75, 496, c => isDark(c, 160)));
console.log('Rail Mail:', bbox(38, 502, 75, 542, c => isDark(c, 160)));

// 6. Wordmark + subtitle on home
console.log('Hero subtitle text:', bbox(100, 410, 600, 480, c => isDark(c, 160)));
console.log('Hero wordmark area (approx):', bbox(100, 130, 700, 405, c => isNotWhite(c, 220)));

// 7. Bottom row: Why join, 4 cards, Upcoming Events panel
console.log('Upcoming Events navy panel:', bbox(980, 680, 1380, 955, ([r,g,b]) => b > r + 15 && r < 35 && g < 55 && b < 100));
console.log('Upcoming Events green tab:', bbox(980, 680, 1300, 740, ([r,g,b]) => g > r + 20 && g > 70 && b < 50));

// 4 cards (borders in #DCE4D8 etc.)
for (let ci = 0; ci < 4; ci++) {
  const cx0 = 300 + ci * 170;
  const cx1 = cx0 + 165;
  const cb = bbox(cx0, 685, cx1, 935, ([r,g,b]) => r < 238 || g < 238 || b < 238);
  const circle = bbox(cx0, 700, cx1, 790, ([r,g,b]) => g > r + 25 && g > 80 && b < 50);
  const corner = bbox(cx0 + 100, 880, cx1, 935, ([r,g,b]) => g > r + 20 && g > 70 && b < 45);
  console.log(`Card ${ci+1}: box=`, cb, 'circle=', circle, 'corner=', corner);
}
// Why join left block
console.log('WHY JOIN chevrons:', bbox(95, 685, 160, 720, ([r,g,b]) => g > r + 15 && g < 180));
console.log('WHY JOIN heading:', bbox(95, 710, 260, 790, c => isDark(c, 120)));
console.log('KNOW MORE btn:', bbox(95, 880, 260, 940, ([r,g,b]) => r < 200 || g < 200 || b < 200));

// 8. Check header-logos@2x.png bounds
const hlogos = readPng('reference/assets/header-logos@2x.png');
console.log(`header-logos@2x: ${hlogos.width}x${hlogos.height}`);
const hCols = [];
let inC = false, startC = 0;
for (let x = 0; x < hlogos.width; x++) {
  let hit = false;
  for (let y = 0; y < hlogos.height; y++) {
    const [r, g, b, a] = px(hlogos, x, y);
    if (a > 20 && (r < 245 || g < 245 || b < 245)) { hit = true; break; }
  }
  if (hit && !inC) { inC = true; startC = x; }
  else if (!hit && inC) { hCols.push([startC, x - 1, x - startC]); inC = false; }
}
if (inC) hCols.push([startC, hlogos.width - 1, hlogos.width - startC]);
console.log('header-logos@2x x-segments (non-white):', hCols.filter(s => s[2] > 2));

// Also find alpha transparency status
console.log('header-logos@2x corner alpha:', px(hlogos, 0, 0), 'wordmark@2x corner:', px(readPng('reference/assets/wordmark@2x.png'), 0, 0), 'robot@2x corner:', px(readPng('reference/assets/hero-robot@2x.png'), 0, 0));

// 9. Sample key colors on home
console.log('Colors:');
console.log('  Wordmark H:', hex(px(home, 165, 225)));
console.log('  Wordmark leaf bright:', hex(px(home, 635, 195)));
console.log('  AGRI-TECH text:', hex(px(home, 200, 325)));
console.log('  Stats lime icon/val (10 NOV):', hex(px(home, 250, 622)));
console.log('  Stats label:', hex(px(home, 230, 597)));
console.log('  Card border:', hex(px(home, 313, 750)));
console.log('  Card circle green:', hex(px(home, 378, 720)));
console.log('  Events green header L/R:', hex(px(home, 1020, 705)), hex(px(home, 1180, 705)));
