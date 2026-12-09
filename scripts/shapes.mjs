#!/usr/bin/env node
// Each style at square, wide (16:9) and tall (9:16) output, side by side:
//   node scripts/shapes.mjs out.png [seed] [style...]
// ADAPT=height|width|area|false overrides the styles' own `adapt` (to try one out).
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { createArt, SKETCHES, STYLES } from '../src/index.js';
const [out, seed = 'shapes', ...names] = process.argv.slice(2);
const list = names.length ? names : STYLES;
const SHAPES = [[300, 300], [400, 225], [169, 300]];
const W = 300 + 400 + 169 + 60, H = 340;
if (process.env.ADAPT) for (const n of list) SKETCHES[n].adapt = process.env.ADAPT === 'false' ? false : process.env.ADAPT;
let body = '';
list.forEach((n, row) => {
  let x = 10;
  const y = row * H + 10;
  for (const [w, h] of SHAPES) {
    let inner;
    try {
      inner = createArt({ style: n, seed, width: w * 4, height: h * 4, idPrefix: `s${row}x${w}-` }).replace(/ width="\d+" height="\d+"/, "").replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
    } catch (e) {
      inner = `<text x="${x}" y="${y + 100}" font-size="12" fill="red">${e.message.slice(0, 50)}</text>`;
    }
    body += `${inner}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#f0f"/>`;
    x += w + 20;
  }
  body += `<text x="10" y="${y + 320}" font-family="Helvetica" font-size="14">${n} (${SKETCHES[n].source}) adapt=${SKETCHES[n].adapt}</text>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${list.length * H}"><rect width="100%" height="100%" fill="#ddd"/>${body}</svg>`;
fs.writeFileSync(out, new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: true } }).render().asPng());
console.log(`wrote ${out}`);
