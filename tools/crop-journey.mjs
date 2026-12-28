// tools/crop-journey.mjs
// Crops exact photographic assets from reference/pages/journey-1440x960.png into assets/
// and writes zoomed inspection strips into out/crops/.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/journey-1440x960.png'));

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

// 1. Hero hand-and-plant + Presidency University campus photo (x=650..1437, y=104..408)
//    Note: excludes 1px dark outer screenshot frame at x=1439.
//    Wait: y=376..408 overlaps top-left corner of dark Numbers panel at x=1139..1400 —
//    we'll inspect out/crops/journey-hero-raw.png and keep pure hero up to y=375 or outpaint/cover under Numbers!
save('assets/journey-hero-raw.png', crop(650, 104, 788, 304));

// 2. Five timeline card photos (exact inside edges avoiding white borders, rounded via CSS)
//    Measured spans at y=505, photo vertical y=457..537 (81px tall)
const cardBoxes = [
  [107, 458, 168, 79], // 2023 The Beginning (sprout)
  [316, 458, 169, 79], // 2024 Building Momentum (students workshop)
  [525, 458, 169, 79], // 2025 Expanding Impact (drone over field)
  [733, 458, 169, 79], // 2026 Scaling New Heights (robotic arm & sprout)
  [940, 458, 169, 79], // Beyond A Sustainable Future (globe in leaves)
];
cardBoxes.forEach(([x, y, w, h], i) => {
  save(`assets/journey-card-${i + 1}.png`, crop(x, y, w, h));
});

// 3. Six Key Milestones thumbnail photos (y=718..776, exact inside edges)
const msBoxes = [
  [319, 719, 99, 57],  // Inaugural Event
  [447, 719, 99, 57],  // First Workshop
  [575, 719, 100, 57], // Harvest Hackathon
  [705, 719, 99, 57],  // First Prototype
  [833, 719, 100, 57], // Industry Visit
  [962, 719, 100, 57], // AgriTech Expo
];
msBoxes.forEach(([x, y, w, h], i) => {
  save(`assets/journey-ms-${i + 1}.png`, crop(x, y, w, h));
});

// 4. Zoom inspection crops (copy verification, icons, Ideas Grow Here, Numbers panel)
fs.mkdirSync('out/crops', { recursive: true });
save('out/crops/journey-copy.png', crop(90, 120, 580, 265));
save('out/crops/journey-hero-right.png', crop(1080, 104, 358, 304));
save('out/crops/journey-numbers.png', crop(1128, 366, 282, 390));
save('out/crops/journey-cards.png', crop(88, 390, 1040, 290));
save('out/crops/journey-milestones.png', crop(44, 694, 1085, 138));
save('out/crops/journey-stats-ideas.png', crop(1275, 845, 130, 90));
