import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const out = PNG.sync.read(fs.readFileSync('out/home.png'));

// 20 canonical test points:
const testPoints = [
  { name: 'Page background top', x: 200, y: 100 },
  { name: 'Navbar background', x: 700, y: 15 },
  { name: 'Navbar Join button center', x: 1320, y: 35 },
  { name: 'Social rail line', x: 61, y: 340 },
  { name: 'Hero explore button center', x: 240, y: 550 },
  { name: 'Hero watch button bg', x: 450, y: 550 },
  { name: 'Stat strip navy background', x: 500, y: 650 },
  { name: 'Stat strip divider 1', x: 384, y: 650 },
  { name: 'Stat strip divider 2', x: 641, y: 650 },
  { name: 'Stat strip divider 3', x: 918, y: 650 },
  { name: 'Why Join background', x: 200, y: 800 },
  { name: 'Why Join button background', x: 180, y: 970 },
  { name: 'Benefit card 1 background', x: 400, y: 850 },
  { name: 'Benefit card 1 icon circle', x: 403, y: 794 },
  { name: 'Benefit card 2 background', x: 580, y: 850 },
  { name: 'Benefit card 3 background', x: 760, y: 850 },
  { name: 'Benefit card 4 background', x: 950, y: 850 },
  { name: 'Upcoming events background', x: 1200, y: 800 },
  { name: 'Upcoming events date box 1 bg', x: 1095, y: 800 },
  { name: 'Upcoming events header tab', x: 1120, y: 755 }
];

console.log('20-POINT COLOR AUDIT (Ref vs Out):');
let maxDiff = 0;
let passCount = 0;

for (const pt of testPoints) {
  const rIdx = (ref.width * pt.y + pt.x) << 2;
  const oIdx = (out.width * pt.y + pt.x) << 2;
  const rRef = ref.data[rIdx], gRef = ref.data[rIdx+1], bRef = ref.data[rIdx+2];
  const rOut = out.data[oIdx], gOut = out.data[oIdx+1], bOut = out.data[oIdx+2];
  
  // Euclidean RGB distance approximation to deltaE
  const delta = Math.sqrt(
    Math.pow(rRef - rOut, 2) +
    Math.pow(gRef - gOut, 2) +
    Math.pow(bRef - bOut, 2)
  );
  if (delta > maxDiff) maxDiff = delta;
  const pass = delta <= 12; // tight perceptual match
  if (pass) passCount++;
  console.log(`${pt.name.padEnd(30)} Ref: [${rRef},${gRef},${bRef}] Out: [${rOut},${gOut},${bOut}] Delta: ${delta.toFixed(1)} ${pass ? 'PASS' : 'WARN'}`);
}
console.log(`\nColor Check Summary: ${passCount} / ${testPoints.length} points match within tolerance. Max Delta: ${maxDiff.toFixed(1)}`);
