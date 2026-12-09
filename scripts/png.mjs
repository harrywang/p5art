#!/usr/bin/env node
// Rasterise: node scripts/png.mjs <style> [seed] [out.png] [width]
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { createArt } from '../src/index.js';
const [style, seed = 'demo', out = `${style}.png`, w = '900'] = process.argv.slice(2);
const t = performance.now();
const svg = createArt({ style, seed });
const ms = performance.now() - t;
const png = new Resvg(svg, { fitTo: { mode: 'width', value: Number(w) } }).render().asPng();
fs.writeFileSync(out, png);
console.log(`${style}  ${(svg.length / 1024).toFixed(0)} kB  ${(svg.match(/<path/g) || []).length} paths  ${ms.toFixed(0)} ms → ${out}`);
