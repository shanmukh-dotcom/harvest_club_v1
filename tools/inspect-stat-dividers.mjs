import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));

// Search for vertical dividers inside stat strip: y=630..680, x=350..1250
// Dividers are thin lines lighter than navy, e.g., rgba(255,255,255,0.15) or rgb(30..80, 50..100, 80..130)
let dividerX = [];
for (let x = 300; x < 1300; x++) {
  // check middle y=650
  const idx = (ref.width * 650 + x) << 2;
  const r = ref.data[idx], g = ref.data[idx+1], b = ref.data[idx+2];
  if (r > 20 && r < 100 && g > 40 && g < 120 && b > 70 && b < 160) {
    dividerX.push({ x, rgb: [r, g, b] });
  }
}

console.log('Divider candidates at y=650:', dividerX);
