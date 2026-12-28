import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const out = PNG.sync.read(fs.readFileSync('out/home.png'));

// Search non-white in ref in Hero Left [110, 150, 650, 440]
// What are the components?
// 1. Wordmark: [123, 171, 627, 278]
// 2. Paragraph: [126, 458, 554, 43]
// 3. Explore button: [127, 528, 234, 47]
// 4. Watch button: [380, 527, 188, 49]

// Let's compare wordmark pixels:
let wDiff = 0, pDiff = 0, bDiff = 0;
for (let y = 150; y < 150 + 440; y++) {
  for (let x = 110; x < 110 + 650; x++) {
    const idx = (ref.width * y + x) << 2;
    const diff = Math.abs(ref.data[idx] - out.data[idx])
               + Math.abs(ref.data[idx+1] - out.data[idx+1])
               + Math.abs(ref.data[idx+2] - out.data[idx+2]);
    if (diff > 30) {
      if (y < 450) wDiff++;
      else if (y < 510) pDiff++;
      else bDiff++;
    }
  }
}
console.log('Hero Left differences:');
console.log('  Wordmark area (y < 450):', wDiff);
console.log('  Paragraph area (450 <= y < 510):', pDiff);
console.log('  Buttons area (y >= 510):', bDiff);
