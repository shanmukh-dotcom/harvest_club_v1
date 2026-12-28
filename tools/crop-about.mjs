import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/about-1440x960.png'));

function crop(x, y, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const si = ((y + dy) * src.width + (x + dx)) * 4;
      const di = (dy * w + dx) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = src.data[si + 3];
    }
  }
  return out;
}

function save(name, png) {
  fs.writeFileSync(name, PNG.sync.write(png));
  console.log(`Saved ${name} (${png.width}x${png.height})`);
}

// 1. Hero curved rover & drone photo (incl. outer green circuit arc + printed "CULTIVATING INNOVATION..." + 4 printed icons)
//    x=796..1439 (644px), y=74..493 (420px) — clean white on left so zero overlap with Sustainability pillar
save('assets/about-hero.png', crop(796, 74, 644, 419));

// 2. Quote photo card (keeping all printed quote text + full "Ideas Grow Here" inside crop)
//    Exact measured edges: x=1091..1416 (326px), y=495..846 (352px)
save('assets/about-quote.png', crop(1091, 495, 326, 352));

// 3. Mission band left foliage decoration (cleanly blends on dark navy band)
save('assets/about-mission-leaves.png', crop(0, 493, 98, 105));

// 4. Stats band right foliage decoration
save('assets/about-stats-leaves.png', crop(1306, 858, 106, 88));

// Also create transparent-edge version of about-hero.png? Check corner pixel first!
const heroCorner = [src.data[(74 * src.width + 796) * 4], src.data[(74 * src.width + 796) * 4 + 1], src.data[(74 * src.width + 796) * 4 + 2]];
console.log('about-hero top-left corner RGB:', heroCorner);

// Measure exact white->green/dark curved edge inside about-hero.png for slow-zoom mask!
const qtl = [src.data[(495 * src.width + 1091) * 4], src.data[(495 * src.width + 1091) * 4 + 1], src.data[(495 * src.width + 1091) * 4 + 2]];
console.log('about-quote top-left corner RGB:', qtl);

// Also extract zoom crop of WWD cards & Mission band so we match exact icon shapes and copy verbatim
fs.mkdirSync('out/crops', { recursive: true });
save('out/crops/about-mission.png', crop(0, 490, 1092, 112));
save('out/crops/about-wwd.png', crop(95, 600, 985, 250));
save('out/crops/about-hex.png', crop(580, 95, 220, 390));
