#!/usr/bin/env node
// docs/gallery.png: every style in a grid, rendered in Chromium (resvg misses
// plus-lighter and some multiply). Dev only; needs a global `playwright`.
//   node scripts/gallery.mjs [out.png] [seed]
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createArt, styles } from '../src/index.js';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));

const [out = 'docs/gallery.png', seed = 'gallery'] = process.argv.slice(2);
// a few seeds that show a style better than the default one
const SEEDS = { 'comic-book-layouts': 'gallery-2' };
const tiles = styles()
  .map((s) => `<figure><div>${createArt({ style: s.name, seed: SEEDS[s.name] ?? seed })}</div><figcaption>${s.name}</figcaption></figure>`)
  .join('');
const html = `<html><head><style>
  body { margin: 0; padding: 24px; background: #fff; font: 13px Helvetica, Arial, sans-serif; width: 1752px; }
  main { display: grid; grid-template-columns: repeat(8, 1fr); gap: 18px 14px; }
  figure { margin: 0; } figcaption { text-align: center; margin-top: 6px; color: #333; }
  div { aspect-ratio: 1; display: grid; place-items: center; background: #f4f4f1; }
  svg { max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; }
</style></head><body><main>${tiles}</main></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
await page.setContent(html, { waitUntil: 'load' });
await page.waitForTimeout(1500);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`wrote ${out}`);
