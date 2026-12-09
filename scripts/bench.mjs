#!/usr/bin/env node
/** Time and size per style over a few seeds: node scripts/bench.mjs [style...] */
import { createArt, STYLES } from '../src/index.js';
const names = process.argv.slice(2).length ? process.argv.slice(2) : STYLES;
const seeds = ['a', 'b', 'c'];
let total = 0;
for (const n of names) {
  const t = performance.now();
  let kb = 0;
  for (const seed of seeds) kb += createArt({ style: n, seed }).length / 1024 / seeds.length;
  const ms = (performance.now() - t) / seeds.length;
  total += ms;
  console.log(`${n.padEnd(28)} ${String(Math.round(ms)).padStart(5)} ms ${String(Math.round(kb)).padStart(6)} kB`);
}
console.log(`\naverage ${(total / names.length).toFixed(0)} ms per piece`);
