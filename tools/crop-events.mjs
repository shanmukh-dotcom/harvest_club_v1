// tools/crop-events.mjs
// Crops exact photographic assets from reference/pages/events-1440x960.png into assets/
// and writes zoomed inspection strips into out/crops/.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/events-1440x960.png'));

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

// 1. Hero drone + campus photo (x=520..1439, y=76..348 -> 918x273, excludes 1px frame right)
save('assets/events-hero.png', crop(520, 76, 918, 273));

// 2. Featured event raw photo (x=104..459, y=452..625 -> 356x174)
//    We'll cleanly remove the printed "WORKSHOD" pill & "15 JUN 2025" box via image-generator
//    and replace them with crisp HTML "WORKSHOP" + "15 JUN 2025" badges.
save('assets/events-featured-raw.png', crop(104, 452, 356, 174));

// 3. Past Events 6 thumbnail photos (exact inside edges)
const pastBoxes = [
  [59, 688, 129, 73],  // Inaugural Event
  [202, 688, 128, 73], // First Workshop
  [344, 688, 128, 73], // Harvest Hackathon
  [486, 688, 128, 73], // Prototype Showcase
  [629, 688, 127, 73], // Industry Visit
  [770, 688, 127, 73], // AgriTech Expo
];
pastBoxes.forEach(([x, y, w, h], i) => {
  save(`assets/events-past-${i + 1}.png`, crop(x, y, w, h));
});

// 4. "Be a Part of What's Next" sprout background (clean center photo region)
save('assets/events-next-sprout.png', crop(1135, 658, 148, 183));

// 5. Inspection crops
fs.mkdirSync('out/crops', { recursive: true });
save('out/crops/events-copy.png', crop(90, 88, 520, 260));
save('out/crops/events-filters.png', crop(95, 356, 1320, 48));
save('out/crops/events-featured.png', crop(44, 412, 810, 240));
save('out/crops/events-upcoming.png', crop(855, 410, 560, 240));
save('out/crops/events-past-row.png', crop(44, 656, 880, 192));
save('out/crops/events-next.png', crop(932, 652, 484, 196));
save('out/crops/events-stats-ideas.png', crop(1275, 850, 140, 92));
