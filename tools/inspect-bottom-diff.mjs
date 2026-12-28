import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const out = PNG.sync.read(fs.readFileSync('out/home.png'));

// Check Why Join Block [105, 735, 210, 275]
// In ref, where is WHY JOIN HARVEST? text, KNOW MORE button?
function checkTextBounds(y1, y2, x1, x2) {
  let rPts = [], oPts = [];
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) {
      const idx = (ref.width * y + x) << 2;
      if (ref.data[idx] < 240 || ref.data[idx+1] < 240 || ref.data[idx+2] < 240) {
        rPts.push({ x, y });
      }
      const oidx = (out.width * y + x) << 2;
      if (out.data[oidx] < 240 || out.data[oidx+1] < 240 || out.data[oidx+2] < 240) {
        oPts.push({ x, y });
      }
    }
  }
  return { refCount: rPts.length, outCount: oPts.length };
}

console.log('Why Join Block:', checkTextBounds(735, 735 + 275, 105, 105 + 210));
console.log('Benefit Card 1 (INNOVATE):', checkTextBounds(745, 982, 323, 323 + 160));
console.log('Upcoming Events Panel:', checkTextBounds(735, 735 + 275, 1055, 1055 + 410));

// Check Upcoming Events background color in ref vs out
const evRefIdx = (ref.width * 800 + 1200) << 2;
const evOutIdx = (out.width * 800 + 1200) << 2;
console.log('Events ref bg:', [ref.data[evRefIdx], ref.data[evRefIdx+1], ref.data[evRefIdx+2]]);
console.log('Events out bg:', [out.data[evOutIdx], out.data[evOutIdx+1], out.data[evOutIdx+2]]);
