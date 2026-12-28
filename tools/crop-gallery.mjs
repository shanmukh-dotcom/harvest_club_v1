// tools/crop-gallery.mjs
// Crops exact hero camera photo, 8 clean gallery tiles (stopping cleanly above baked bottom text
// so crisp HTML titles/captions render over a dark gradient with ZERO leftover letters and ZERO face edits),
// video card drone photo, and inspection strips from reference/pages/gallery-1440x960.png.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/gallery-1440x960.png'));

function crop(x, y, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const si = ((y + dy) * src.width + (x + dx)) * 4;
      const di = (dy * w + dx) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = 255;
    }
  }
  return out;
}

function save(name, png) {
  fs.writeFileSync(name, PNG.sync.write(png));
  console.log(`Saved ${name} (${png.width}x${png.height})`);
}

// 1. Hero camera photo (x=592..1438, y=73..318 -> 846x245)
save('assets/gallery-hero.png', crop(592, 73, 846, 245));

// 2. 4x2 Gallery photo tiles (clean upper photo stopping ABOVE printed title/subtitle/arrow)
//    Measured exact inner photo boundaries (zero white gutter, zero neighbor strip):
//    Row 1 gaps: [75..83], [356..361], [602..607], [847..852], [1088..1095]
//    Row 2 gaps: [75..83], [327..332], [591..596], [848..853], [1088..1095]
const tileBoxes = [
  [85, 383, 269, 161],  // 1. Inaugural Event 2023 (x=85..354)
  [363, 383, 237, 161], // 2. AI in Agriculture Workshop (x=363..600)
  [609, 383, 236, 161], // 3. HARVEST Hackathon (x=609..845)
  [854, 383, 232, 161], // 4. Prototype Showcase (x=854..1086)
  [85, 604, 240, 156],  // 5. Expert Talk Series (x=85..325)
  [334, 604, 255, 156], // 6. Industry Visit (x=334..589)
  [598, 604, 248, 156], // 7. HARVEST Day (x=598..846)
  [855, 604, 231, 156], // 8. Competitions (x=855..1086)
];
tileBoxes.forEach(([x, y, w, h], i) => {
  save(`assets/gallery-tile-${i + 1}.png`, crop(x, y, w, h));
});

// 3. Video card drone photo (stopping cleanly above printed "A Glimpse of HARVEST" & "02:36")
save('assets/gallery-video.png', crop(1103, 563, 305, 102));

// 4. Inspection crops
fs.mkdirSync('out/crops', { recursive: true });
save('out/crops/gallery-grid-full.png', crop(80, 380, 1012, 434));
save('out/crops/gallery-right-col.png', crop(1098, 378, 320, 440));
save('out/crops/gallery-filters.png', crop(80, 324, 1340, 48));
