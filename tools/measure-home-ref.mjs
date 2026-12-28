import fs from 'fs';
import { PNG } from 'pngjs';

const png = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

function findBox(searchX1, searchY1, searchX2, searchY2, predicate) {
  let minX = png.width, maxX = 0, minY = png.height, maxY = 0;
  let count = 0;
  for (let y = searchY1; y <= searchY2; y++) {
    for (let x = searchX1; x <= searchX2; x++) {
      const idx = (png.width * y + x) << 2;
      const r = png.data[idx], g = png.data[idx+1], b = png.data[idx+2], a = png.data[idx+3];
      if (predicate(r, g, b, a, x, y)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
      }
    }
  }
  if (count === 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, count };
}

// 1. Stat strip: dark navy background
const statStrip = findBox(100, 580, 1470, 725, (r, g, b) => (r < 30 && g < 40 && b < 70));

// 2. Buttons in hero
const btnExplore = findBox(115, 515, 375, 585, (r, g, b) => (r > 30 && r < 70 && g > 60 && g < 110 && b < 50));
const btnWatch = findBox(370, 515, 580, 585, (r, g, b) => (r > 190 && r < 235 && g > 190 && g < 235 && b > 200 && b < 240));

// 3. Why Join Card
const whyJoinCard = findBox(100, 730, 315, 1010, (r, g, b, a, x, y) => {
  // Border is slight grey/green
  return (x === 111 || x === 312 || y === 745 || y === 992) && (r < 240);
});

// 4. Benefit cards:
const benefit1 = findBox(315, 735, 495, 1000, (r, g, b, a, x, y) => (x === 323 || x === 489 || y === 745 || y === 990) && r < 240);
const benefit2 = findBox(500, 735, 680, 1000, (r, g, b, a, x, y) => (x === 506 || x === 672 || y === 745 || y === 990) && r < 240);
const benefit3 = findBox(680, 735, 860, 1000, (r, g, b, a, x, y) => (x === 689 || x === 855 || y === 745 || y === 990) && r < 240);
const benefit4 = findBox(865, 735, 1045, 1000, (r, g, b, a, x, y) => (x === 872 || x === 1038 || y === 745 || y === 990) && r < 240);

// 5. Events panel
const eventsPanel = findBox(1050, 730, 1465, 1015, (r, g, b) => (r < 30 && g < 40 && b < 65));

// 6. Join Harvest Nav Button
const navJoin = findBox(1220, 15, 1425, 75, (r, g, b) => (r > 60 && r < 120 && g > 110 && g < 160 && b < 80));

// 7. Hamburger
const navHamburger = findBox(1440, 20, 1475, 70, (r, g, b) => (r < 50 && g < 50 && b < 50));

console.log('MEASURED STRUCTURAL CONTAINERS:');
console.log('stat-strip:', statStrip);
console.log('hero-btn-explore:', btnExplore);
console.log('hero-btn-watch:', btnWatch);
console.log('why-join-card:', whyJoinCard);
console.log('benefit-card-1:', benefit1);
console.log('benefit-card-2:', benefit2);
console.log('benefit-card-3:', benefit3);
console.log('benefit-card-4:', benefit4);
console.log('events-panel:', eventsPanel);
console.log('nav-btn-join:', navJoin);
console.log('nav-hamburger:', navHamburger);
