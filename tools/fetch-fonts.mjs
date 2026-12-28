import fs from 'node:fs';
import path from 'node:path';

const OUT = 'assets/fonts';
fs.mkdirSync(OUT, { recursive: true });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const families = [
  'Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;1,700;1,800',
  'Inter:wght@400;500;600;700;800',
  'Caveat:wght@500;600;700',
];

let cssOut = '/* Self-hosted fonts (Barlow Condensed, Inter, Caveat) */\n';
let count = 0;

for (const fam of families) {
  const url = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  const css = await res.text();
  // Keep only latin blocks (skip cyrillic/vietnamese/etc.)
  const blocks = css.split('@font-face').slice(1);
  for (const rawBlock of blocks) {
    const prevChunk = css.slice(0, css.indexOf(rawBlock));
    const commentMatch = [...prevChunk.matchAll(/\/\*\s*([^*]+?)\s*\*\//g)].pop();
    const subset = commentMatch ? commentMatch[1].trim() : 'latin';
    if (subset !== 'latin') continue;
    const block = '@font-face' + rawBlock.slice(0, rawBlock.indexOf('}') + 1);
    const urlMatch = block.match(/url\((https:\/\/[^)]+\.woff2)\)/);
    if (!urlMatch) continue;
    const fontUrl = urlMatch[1];
    const famMatch = block.match(/font-family:\s*'([^']+)'/);
    const styleMatch = block.match(/font-style:\s*(\w+)/);
    const weightMatch = block.match(/font-weight:\s*([\d\s]+)/);
    const fname = `${famMatch[1].toLowerCase().replace(/\s+/g, '-')}-${weightMatch[1].trim().replace(/\s+/g, '-')}-${styleMatch[1]}.woff2`;
    const fRes = await fetch(fontUrl, { headers: { 'User-Agent': UA } });
    if (!fRes.ok) throw new Error(`Failed font ${fontUrl}: ${fRes.status}`);
    const buf = Buffer.from(await fRes.arrayBuffer());
    fs.writeFileSync(path.join(OUT, fname), buf);
    cssOut += block.replace(fontUrl, `./${fname}`) + '\n\n';
    console.log(`Saved ${fname} (${buf.length} bytes)`);
    count++;
  }
}

fs.writeFileSync(path.join(OUT, 'fonts.css'), cssOut);
console.log(`Done: ${count} woff2 files + fonts.css`);
