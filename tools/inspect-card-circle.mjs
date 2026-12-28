import fs from 'fs';
import { PNG } from 'pngjs';

const ref = PNG.sync.read(fs.readFileSync('reference/page-home.png'));
const out = PNG.sync.read(fs.readFileSync('out/home.png'));

// Center of Card 1 icon circle: x=323 + 80 = 403, y=794
const rIdx = (ref.width * 794 + 403) << 2;
const oIdx = (out.width * 794 + 403) << 2;
console.log('Card 1 circle ref center:', [ref.data[rIdx], ref.data[rIdx+1], ref.data[rIdx+2]]);
console.log('Card 1 circle out center:', [out.data[oIdx], out.data[oIdx+1], out.data[oIdx+2]]);
