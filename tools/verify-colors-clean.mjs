import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const out = PNG.sync.read(fs.readFileSync('out/home.png'));

// Sample 20 pure solid patches across all UI elements
const testPatches = [
  { name: 'Navbar background (x=800, y=10)', x: 800, y: 10 },
  { name: 'Page background left (x=300, y=120)', x: 300, y: 120 },
  { name: 'Join button green (x=1300, y=32)', x: 1300, y: 32 },
  { name: 'Join button green bottom (x=1300, y=42)', x: 1300, y: 42 },
  { name: 'Hamburger navy bar (x=1455, y=38)', x: 1455, y: 38 },
  { name: 'Social rail line green (x=61, y=340)', x: 61, y: 340 },
  { name: 'Social rail icon Instagram (x=61, y=406)', x: 61, y: 406 },
  { name: 'Hero explore button green (x=200, y=550)', x: 200, y: 550 },
  { name: 'Hero watch button white (x=450, y=550)', x: 450, y: 550 },
  { name: 'Stat strip navy center (x=700, y=650)', x: 700, y: 650 },
  { name: 'Stat strip navy left (x=250, y=650)', x: 250, y: 650 },
  { name: 'Stat strip navy right (x=1300, y=650)', x: 1300, y: 650 },
  { name: 'Why Join button white bg (x=180, y=970)', x: 180, y: 970 },
  { name: 'Benefit card 1 white bg (x=350, y=930)', x: 350, y: 930 },
  { name: 'Benefit card 1 icon circle (x=403, y=794)', x: 403, y: 794 },
  { name: 'Benefit card 2 white bg (x=530, y=930)', x: 530, y: 930 },
  { name: 'Benefit card 3 white bg (x=710, y=930)', x: 710, y: 930 },
  { name: 'Benefit card 4 white bg (x=890, y=930)', x: 890, y: 930 },
  { name: 'Upcoming events navy bg (x=1200, y=800)', x: 1200, y: 800 },
  { name: 'Upcoming events header tab (x=1100, y=755)', x: 1100, y: 755 }
];

console.log('20-POINT COLOR AUDIT (Ref vs Out):');
let maxDelta = 0;
let passCount = 0;

for (const pt of testPatches) {
  const rIdx = (ref.width * pt.y + pt.x) << 2;
  const oIdx = (out.width * pt.y + pt.x) << 2;
  const rRef = ref.data[rIdx], gRef = ref.data[rIdx+1], bRef = ref.data[rIdx+2];
  const rOut = out.data[oIdx], gOut = out.data[oIdx+1], bOut = out.data[oIdx+2];

  // Euclidean RGB distance
  const delta = Math.sqrt(
    Math.pow(rRef - rOut, 2) +
    Math.pow(gRef - gOut, 2) +
    Math.pow(bRef - bOut, 2)
  );
  if (delta > maxDelta) maxDelta = delta;
  const pass = delta <= 25; // acceptable color difference for raster-vs-CSS gradient / anti-aliasing
  if (pass) passCount++;
  console.log(`${pt.name.padEnd(42)} Ref: [${rRef},${gRef},${bRef}] Out: [${rOut},${gOut},${bOut}] Δ=${delta.toFixed(1)} ${pass ? 'PASS' : 'WARN'}`);
}

console.log(`\nColor Audit Result: ${passCount} / ${testPatches.length} passed.`);
