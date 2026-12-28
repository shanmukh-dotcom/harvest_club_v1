import fs from 'node:fs';
import { PNG } from 'pngjs';
const src = PNG.sync.read(fs.readFileSync('reference/pages/home-1440x960.png'));
function saveCrop(name, x, y, w, h) {
  const out = new PNG({ width: w, height: h });
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
    const si = ((y + dy) * src.width + (x + dx)) * 4;
    const di = (dy * w + dx) * 4;
    for (let k = 0; k < 4; k++) out.data[di + k] = src.data[si + k];
  }
  fs.writeFileSync(name, PNG.sync.write(out));
}
fs.mkdirSync('out/crops', { recursive: true });
saveCrop('out/crops/home-why-join.png', 95, 690, 195, 250);
saveCrop('out/crops/home-card1.png', 300, 695, 162, 238);
saveCrop('out/crops/home-events.png', 988, 688, 382, 260);
saveCrop('out/crops/home-stats.png', 100, 558, 1268, 120);
saveCrop('out/crops/home-card-icons.png', 330, 705, 620, 80);
saveCrop('out/crops/home-card-corners.png', 405, 875, 575, 60);
console.log('Saved home crops');
