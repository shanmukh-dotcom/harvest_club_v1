// tools/crop-collaborations.mjs
// Crops exact hero handshake photo, all 8 real partner logos (NEVER redrawn/generated),
// partner banner sprout+campus photo (pure photo without printed text/button), and leaf accents
// from reference/pages/collaborations-1440x960.png.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('reference/pages/collaborations-1440x960.png'));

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

// 1. Hero handshake photo (x=622..1439 -> 817x263, ZERO stray letters on left)
save('assets/collab-hero.png', crop(622, 73, 817, 263));

// 2. All 8 real partner logos (with clean white margin, mix-blend-mode: multiply in CSS)
const logos = [
  ['nabard', 122, 412, 76, 86],
  ['icar', 283, 412, 72, 86],
  ['tata', 423, 412, 114, 86],
  ['bosch', 581, 428, 126, 48],
  ['corteva', 752, 412, 110, 86],
  ['iitb', 923, 411, 88, 86],
  ['cropin', 1081, 417, 113, 64],
  ['wwf', 1273, 413, 71, 84],
];
for (const [id, x, y, w, h] of logos) {
  save(`assets/partner-${id}.png`, crop(x, y, w, h));
}

// 3. Partner banner pure sprout + campus photo (strictly right of printed text & button)
save('assets/collab-banner-sprout.png', crop(672, 616, 277, 226));

// 4. Clean leaf accents from reference
save('assets/collab-why-leaves.png', crop(358, 742, 104, 100));
save('assets/collab-quote-leaves.png', crop(1300, 646, 92, 86));
save('assets/collab-edge-leaf-l.png', crop(0, 588, 49, 174));
save('assets/collab-edge-leaf-r.png', crop(1390, 444, 50, 176));

// 5. Left-extension guide for optional hero sunrise scenery outpaint (zero text/people on left)
const GW = 468, GH = 263, OVERLAP = 200;
const guide = new PNG({ width: GW, height: GH });
const hero = crop(606, 73, 833, 263);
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
save(`${scratch}/collab-hero-left-guide.png`, guide);
