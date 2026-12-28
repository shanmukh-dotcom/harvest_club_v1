// tools/crop-people.mjs
// Crops exact portraits, hero group photo, faculty sprout, leaves, and trees
// from reference/pages/people-v2-1440x960.png into assets/ (NEVER alters faces).
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/people-v2-1440x960.png'));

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

// 1. Hero team group photo with campus (x=548..1439, y=72..340 -> 891x268, excludes right edge frame)
save('assets/people-hero.png', crop(548, 72, 891, 268));

// 2. Six Core Team portraits (exact boxes, whole heads intact, y=400..476 -> 77px tall)
const coreBoxes = [
  [284, 400, 117, 77], // Rohan Mehta
  [427, 400, 119, 77], // Ananya Iyer
  [573, 400, 117, 77], // Karthik Rao
  [718, 400, 126, 77], // Sneha Kulkarni
  [872, 400, 121, 77], // Aditya Verma
  [1022, 400, 120, 77], // Muskan Khan
];
coreBoxes.forEach(([x, y, w, h], i) => {
  save(`assets/people-core-${i + 1}.png`, crop(x, y, w, h));
});

// 3. Two Faculty Advisors portraits (exact boxes, whole heads intact, y=582..679 -> 98px tall)
save('assets/people-fac-1.png', crop(372, 582, 99, 98)); // Dr. S. Narayanan
save('assets/people-fac-2.png', crop(635, 582, 99, 98)); // Dr. Kavitha R.

// 4. Four Legacy former president portraits (exact boxes, y=732..811 -> 80px tall)
const legBoxes = [
  [405, 732, 63, 80], // Arjun Malhotra
  [596, 732, 65, 80], // Ishita Reddy
  [788, 732, 64, 80], // Vikram Sinha
  [981, 732, 66, 80], // Nandini Sharma
];
legBoxes.forEach(([x, y, w, h], i) => {
  save(`assets/people-leg-${i + 1}.png`, crop(x, y, w, h));
});

// 5. Decorations: Core band left leaves, right pale leaf, Faculty band sprout, Legacy left & right trees
save('assets/people-core-leaves-l.png', crop(10, 344, 152, 214));
save('assets/people-core-leaves-r.png', crop(1352, 344, 88, 214));
save('assets/people-fac-sprout.png', crop(1056, 560, 210, 134));
save('assets/people-tree-l.png', crop(0, 695, 165, 160));
save('assets/people-tree-r.png', crop(1152, 695, 165, 160));

// 6. Zoom inspection crops
fs.mkdirSync('out/crops', { recursive: true });
save('out/crops/people-core.png', crop(180, 342, 1210, 214));
save('out/crops/people-faculty.png', crop(100, 558, 1330, 138));
save('out/crops/people-legacy.png', crop(160, 696, 1270, 156));
save('out/crops/people-hero-values.png', crop(90, 275, 580, 68));
save('out/crops/people-fac-left-leaf.png', crop(0, 558, 150, 138));
