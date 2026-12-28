import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node tools/audit.mjs <page>');
  process.exit(1);
}

const pageName = args[0].replace(/\.html$/, '');
const specPath = path.join(rootDir, 'spec', `${pageName}.json`);
const measurePath = path.join(rootDir, 'out', `${pageName}.measure.json`);

if (!fs.existsSync(specPath)) {
  console.error(`Spec file not found: ${specPath}`);
  process.exit(1);
}
if (!fs.existsSync(measurePath)) {
  console.error(`Measure file not found: ${measurePath}. Run 'node tools/measure.mjs ${pageName}' first.`);
  process.exit(1);
}

const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const measured = JSON.parse(fs.readFileSync(measurePath, 'utf8'));

console.log(`\n========================================================================`);
console.log(`BOUNDING BOX AUDIT: ${pageName}`);
console.log(`========================================================================`);
console.log(`Element Key                    Expected [x, y, w, h]    Measured [x, y, w, h]    Delta [Δx, Δy, Δw, Δh]  Status`);
console.log(`-------------------------------------------------------------------------------------------------------------`);

let total = 0;
let within2px = 0;
let within4px = 0;
let maxDelta = 0;
let worstElement = '';

const keys = Array.isArray(spec) ? spec.map(s => s.id || s.name) : Object.keys(spec);

for (const key of keys) {
  const item = Array.isArray(spec) ? spec.find(s => (s.id || s.name) === key) : spec[key];
  if (!item || (!item.rect && !item.box && item.x === undefined)) continue;
  const target = item.rect || item.box || [item.x, item.y, item.w, item.h];
  const actual = measured[key];

  if (!actual) {
    console.log(`${key.padEnd(30)} MISSING IN MEASUREMENT`);
    continue;
  }

  total++;
  const dx = Math.round(actual.x - target[0]);
  const dy = Math.round(actual.y - target[1]);
  const dw = Math.round(actual.w - target[2]);
  const dh = Math.round(actual.h - target[3]);

  const maxElementDelta = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dw), Math.abs(dh));
  if (maxElementDelta > maxDelta) {
    maxDelta = maxElementDelta;
    worstElement = key;
  }

  const is2px = maxElementDelta <= 2;
  const is4px = maxElementDelta <= 4;
  if (is2px) within2px++;
  if (is4px) within4px++;

  const expStr = `[${target[0]}, ${target[1]}, ${target[2]}, ${target[3]}]`.padEnd(24);
  const actStr = `[${actual.x}, ${actual.y}, ${actual.w}, ${actual.h}]`.padEnd(24);
  const dStr = `[${dx >= 0 ? '+' + dx : dx}, ${dy >= 0 ? '+' + dy : dy}, ${dw >= 0 ? '+' + dw : dw}, ${dh >= 0 ? '+' + dh : dh}]`.padEnd(23);
  const status = is2px ? 'PASS (≤2px)' : (is4px ? 'WARN (≤4px)' : 'FAIL (>4px)');

  console.log(`${key.padEnd(30)} ${expStr} ${actStr} ${dStr} ${status}`);
}

const pct2px = total > 0 ? ((within2px / total) * 100).toFixed(1) : 0;
const pct4px = total > 0 ? ((within4px / total) * 100).toFixed(1) : 0;

console.log(`-------------------------------------------------------------------------------------------------------------`);
console.log(`SUMMARY:`);
console.log(`  Total Elements:  ${total}`);
console.log(`  Within ±2px:     ${within2px} / ${total} (${pct2px}%) — Target: ≥95%`);
console.log(`  Within ±4px:     ${within4px} / ${total} (${pct4px}%) — Target: 100%`);
console.log(`  Max Delta:       ${maxDelta}px (Worst: ${worstElement})`);
console.log(`  Gate Status:     ${(pct2px >= 95 && maxDelta <= 4) ? 'PASSED ✅' : 'FAILED ❌'}`);
console.log(`========================================================================\n`);
