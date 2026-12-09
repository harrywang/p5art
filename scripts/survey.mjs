#!/usr/bin/env node
// For each style: SVG size, paths, ms, noLoop. node scripts/survey.mjs [style...]
import { createContext } from '../src/p5.js';
import { createArt, SKETCHES, STYLES } from '../src/index.js';
const names = process.argv.slice(2).length ? process.argv.slice(2) : STYLES;
for (const n of names) {
  const t = performance.now();
  try {
    const svg = createArt({ style: n, seed: 'survey' });
    const ms = performance.now() - t;
    console.log(`${n.padEnd(28)} ${String(Math.round(svg.length / 1024)).padStart(6)} kB ${String((svg.match(/<path/g) || []).length).padStart(7)} paths ${String(Math.round(ms)).padStart(6)} ms  frames=${SKETCHES[n].frames}`);
  } catch (e) {
    console.log(`${n.padEnd(28)} ERROR ${e.message.split('\n')[0]}`);
  }
}
