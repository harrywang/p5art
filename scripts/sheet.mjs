#!/usr/bin/env node
// Contact sheet PNG: node scripts/sheet.mjs out.png [cols] [seed] [style...]
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { createArt, SKETCHES, STYLES } from '../src/index.js';
const [out, cols = '6', seed = 'sheet', ...names] = process.argv.slice(2);
const list = names.length ? names : STYLES;
const C = Number(cols), W = 300, H = 230, R = Math.ceil(list.length / C);
let body = '';
list.forEach((n, i) => {
  const x = (i % C) * W, y = Math.floor(i / C) * H;
  let inner;
  try {
    inner = createArt({ style: n, seed, size: null }).replace('<svg ', `<svg x="${x + 6}" y="${y + 6}" width="${W - 12}" height="${H - 34}" `);
  } catch (e) {
    inner = `<text x="${x + 10}" y="${y + 100}" font-size="12" fill="red">${e.message.slice(0, 40)}</text>`;
  }
  body += `<rect x="${x + 6}" y="${y + 6}" width="${W - 12}" height="${H - 34}" fill="none" stroke="#ccc"/>${inner}<text x="${x + W / 2}" y="${y + H - 12}" font-family="Helvetica, Arial" font-size="14" text-anchor="middle">${n} (${SKETCHES[n].source})</text>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${C * W} ${R * H}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
fs.writeFileSync(out, new Resvg(svg, { fitTo: { mode: 'width', value: C * W }, font: { loadSystemFonts: true } }).render().asPng());
console.log(`wrote ${out}`);
