// tools/crop-contact.mjs
// Crops exact hero campus photo, campus map with Presidency University pin,
// dark form top-right leaf accent, and bottom-left leaf decoration from reference/pages/contact-1440x960.png.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/contact-1440x960.png'));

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

// 1. Hero campus photo (x=548..1439, y=73..332 -> 891x259)
save('assets/contact-hero.png', crop(548, 73, 891, 259));

// 2. Map with Presidency University pin (x=44..499, y=636..813 -> 455x177)
save('assets/contact-map.png', crop(44, 636, 455, 177));

// 3. Dark form panel top-right leaf cluster (trimmed above vertical divider line)
save('assets/contact-form-leaves-tr.png', crop(1278, 342, 130, 118));

// 4. Bottom-left leaf cluster (above stats band y=714..850)
save('assets/contact-leaf-bl.png', crop(0, 714, 96, 138));

// 5. Left-extension guide for optional hero sunrise trees/sky outpaint
const GW = 461, GH = 259, OVERLAP = 215;
const guide = new PNG({ width: GW, height: GH });
const hero = crop(548, 73, 891, 259);
for (let y = 0; y < GH; y++) {
  for (let x = 0; x < GW; x++) {
    const oi = (y * GW + x) * 4;
    if (x < GW - OVERLAP) {
      guide.data[oi] = 220; guide.data[oi + 1] = 224; guide.data[oi + 2] = 228; guide.data[oi + 3] = 255;
    } else {
      const sx = x - (GW - OVERLAP);
      const si = (y * hero.width + sx) * 4;
      guide.data[oi] = hero.data[si]; guide.data[oi + 1] = hero.data[si + 1]; guide.data[oi + 2] = hero.data[si + 2]; guide.data[oi + 3] = 255;
    }
  }
}
const scratch = 'C:/Users/chenn/.gemini/antigravity/brain/dbfe15c1-4be3-4300-9aca-5da09b366823/scratch';
fs.mkdirSync(scratch, { recursive: true });
save(`${scratch}/contact-hero-left-guide.png`, guide);
