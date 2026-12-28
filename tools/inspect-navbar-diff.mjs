import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const out = PNG.sync.read(fs.readFileSync('out/home.png'));

// Check navbar region y=0..72
let diffCount = 0;
let bgDiff = 0;
let textDiff = 0;
let logoDiff = 0;

for (let y = 0; y < 72; y++) {
  for (let x = 0; x < 1536; x++) {
    const idx = (ref.width * y + x) << 2;
    const dr = Math.abs(ref.data[idx] - out.data[idx]);
    const dg = Math.abs(ref.data[idx+1] - out.data[idx+1]);
    const db = Math.abs(ref.data[idx+2] - out.data[idx+2]);
    if (dr > 10 || dg > 10 || db > 10) {
      diffCount++;
      if (x < 500) logoDiff++;
      else if (x < 1220) textDiff++;
      else bgDiff++;
    }
  }
}

console.log('Navbar total mismatched pixels (>10 delta):', diffCount, '/', 72 * 1536);
console.log('  in logos (x < 500):', logoDiff);
console.log('  in links (500 <= x < 1220):', textDiff);
console.log('  in actions/btn (x >= 1220):', bgDiff);

// Check background color at (10, 10)
console.log('Ref at (10,10):', [ref.data[40], ref.data[41], ref.data[42]]);
console.log('Out at (10,10):', [out.data[40], out.data[41], out.data[42]]);
