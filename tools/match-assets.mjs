import fs from 'node:fs';
import { PNG } from 'pngjs';

function readPng(p) { return PNG.sync.read(fs.readFileSync(p)); }

// Downsample helper for fast SAD matching
function sample(png, x, y) {
  const xi = Math.max(0, Math.min(png.width - 1, Math.round(x)));
  const yi = Math.max(0, Math.min(png.height - 1, Math.round(y)));
  const i = (yi * png.width + xi) * 4;
  return [png.data[i], png.data[i+1], png.data[i+2]];
}

const home = readPng('reference/pages/home-1440x960.png');
const robot = readPng('reference/assets/hero-robot@2x.png');
const wm = readPng('reference/assets/wordmark@2x.png');

function matchAsset(asset, name, xRange, yRange, scaleRange, stepXY, stepS, clipBot) {
  let best = { err: Infinity };
  const samplePts = [];
  for (let ay = 0; ay < asset.height; ay += 24) {
    for (let ax = 0; ax < asset.width; ax += 24) {
      const [r, g, b] = sample(asset, ax, ay);
      if (r < 245 || g < 245 || b < 245) samplePts.push([ax, ay, r, g, b]);
    }
  }
  for (let s = scaleRange[0]; s <= scaleRange[1]; s += stepS) {
    for (let oy = yRange[0]; oy <= yRange[1]; oy += stepXY) {
      for (let ox = xRange[0]; ox <= xRange[1]; ox += stepXY) {
        let err = 0, n = 0;
        for (const [ax, ay, ar, ag, ab] of samplePts) {
          const hx = ox + ax * s;
          const hy = oy + ay * s;
          if (hx < 0 || hx >= home.width || hy < 0 || hy >= clipBot) continue;
          const [hr, hg, hb] = sample(home, hx, hy);
          err += Math.abs(hr - ar) + Math.abs(hg - ag) + Math.abs(hb - ab);
          n++;
        }
        const avg = n ? err / n : Infinity;
        if (avg < best.err) best = { err: avg, ox, oy, s, w: asset.width * s, h: asset.height * s, n };
      }
    }
  }
  console.log(`${name} best:`, best);
  return best;
}

// Match hero-robot@2x dark blue/black pixels across wide range
const rc = matchAsset(robot, 'robot-coarse', [670, 810], [44, 136], [0.44, 0.56], 8, 0.015, 563);
matchAsset(robot, 'robot-fine', [rc.ox - 12, rc.ox + 12], [rc.oy - 12, rc.oy + 12], [rc.s - 0.02, rc.s + 0.02], 2, 0.003, 563);

// Match wordmark@2x HARVEST letters only (top 260px of 450px)
let wmBest = { err: Infinity };
const wmPts = [];
for (let ay = 0; ay < 255; ay += 14) {
  for (let ax = 0; ax < wm.width; ax += 14) {
    const [r, g, b] = sample(wm, ax, ay);
    if (r < 120 && g < 120 && b < 120) wmPts.push([ax, ay, r, g, b]);
  }
}
for (let s = 0.45; s <= 0.56; s += 0.005) {
  for (let oy = 148; oy <= 176; oy += 2) {
    for (let ox = 104; ox <= 134; ox += 2) {
      let err = 0;
      for (const [ax, ay, ar, ag, ab] of wmPts) {
        const [hr, hg, hb] = sample(home, ox + ax * s, oy + ay * s);
        err += Math.abs(hr - ar) + Math.abs(hg - ag) + Math.abs(hb - ab);
      }
      const avg = err / wmPts.length;
      if (avg < wmBest.err) wmBest = { err: avg, ox, oy, s, w: wm.width * s, h: wm.height * s };
    }
  }
}
console.log('wordmark-top-letters best:', wmBest);
