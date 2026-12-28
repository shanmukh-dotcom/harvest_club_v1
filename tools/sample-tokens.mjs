import fs from 'fs';
import { PNG } from 'pngjs';

const homePng = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const aboutPng = PNG.sync.read(fs.readFileSync('reference/page-about.png'));
const journeyPng = PNG.sync.read(fs.readFileSync('reference/page-journey.png'));

function sample(png, x, y, w = 1, h = 1) {
  let rSum = 0, gSum = 0, bSum = 0, count = 0;
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const px = x + dx, py = y + dy;
      if (px >= 0 && px < png.width && py >= 0 && py < png.height) {
        const idx = (png.width * py + px) << 2;
        rSum += png.data[idx];
        gSum += png.data[idx + 1];
        bSum += png.data[idx + 2];
        count++;
      }
    }
  }
  const r = Math.round(rSum / count);
  const g = Math.round(gSum / count);
  const b = Math.round(bSum / count);
  const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0').toUpperCase()).join('');
  return { hex, r, g, b };
}

const points = [
  { name: '--page-bg (Home top-left)', png: homePng, x: 20, y: 150, w: 10, h: 10 },
  { name: '--page-bg (Home bottom)', png: homePng, x: 20, y: 800, w: 10, h: 10 },
  { name: '--navy-900 (Stat strip navy)', png: homePng, x: 500, y: 650, w: 10, h: 10 },
  { name: '--lime-300 (Stat number 10 NOV)', png: homePng, x: 130, y: 673, w: 2, h: 2 },
  { name: '--lime-300 (Stat number 500+)', png: homePng, x: 395, y: 673, w: 2, h: 2 },
  { name: '--green-700 (Explore button green)', png: homePng, x: 200, y: 550, w: 10, h: 10 },
  { name: '--green-700 (Join Harvest button)', png: homePng, x: 1320, y: 46, w: 10, h: 10 },
  { name: '--navy-950 (AGRI-TECH text)', png: homePng, x: 200, y: 350, w: 4, h: 4 },
  { name: '--green-950 (HARVEST big wordmark)', png: homePng, x: 200, y: 240, w: 4, h: 4 },
  { name: '--green-500 (INNOVATE text)', png: homePng, x: 150, y: 412, w: 4, h: 4 },
  { name: '--ink (Hero paragraph body)', png: homePng, x: 200, y: 475, w: 2, h: 2 },
  { name: '--card-bg (Why Join card)', png: homePng, x: 180, y: 850, w: 10, h: 10 },
  { name: '--card-border (Card border stroke)', png: homePng, x: 111, y: 850, w: 1, h: 5 },
  { name: '--card-bg (Benefit card 1)', png: homePng, x: 400, y: 850, w: 10, h: 10 },
  { name: '--green-950 (Card icon circle)', png: homePng, x: 406, y: 794, w: 6, h: 6 },
  { name: '--navy-950 (Upcoming events panel)', png: homePng, x: 1200, y: 850, w: 10, h: 10 },
  { name: '--lime-500 (Events header text)', png: homePng, x: 1120, y: 760, w: 3, h: 3 },
  { name: '--pill-bg (Active filter pill)', png: aboutPng, x: 150, y: 395, w: 10, h: 10 },
  { name: '--muted (Secondary text)', png: homePng, x: 400, y: 890, w: 2, h: 2 },
  { name: '--rail-green (Left rail line)', png: homePng, x: 62, y: 340, w: 2, h: 10 },
  { name: '--stat-divider (Stat strip divider)', png: homePng, x: 383, y: 650, w: 1, h: 10 },
];

console.log('========================================================================');
console.log('COLOR SAMPLING REPORT (21 Verification Points across References):');
console.log('========================================================================');
for (const pt of points) {
  const c = sample(pt.png, pt.x, pt.y, pt.w, pt.h);
  console.log(`${pt.name.padEnd(42)} -> ${c.hex}  rgb(${c.r}, ${c.g}, ${c.b})`);
}
console.log('========================================================================\n');
