#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { generate, styles, STYLES } from '../src/index.js';

const HELP = `p5art — generative SVG art from the p5ycho sketches

Usage
  p5art                          one random piece (random style) to stdout
  p5art -s apparatus > a.svg     one piece in a given style
  p5art -n 20 -o out             20 random pieces into out/
  p5art -s tectonic --seed 42    the same piece every time

Options
  -s, --style <name>    style name (see --list), or "random" (default)
  -n, --count <n>       number of pieces (more than one needs --out)
  -o, --out <dir>       output directory; files are named <style>-<seed>.svg
      --seed <text>     same style + seed gives the same SVG
      --size <px>       width and height (default 1000: every piece the same square);
                        "fluid" leaves them out so CSS sizes it
      --width <px>      output width (overrides --size)
      --height <px>     output height (overrides --size)
      --fit none        the sketch's original canvas shape (width sets the size)
      --keep-layout     draw on the original canvas and fit it into the box
                        (with --fit contain, the default, or cover) instead of
                        redrawing the sketch at the box's shape
  -b, --background <c>  override the background: a CSS colour, or "none"
  -m, --mono            black and white (each colour becomes the gray of its brightness)
      --title <text>    accessible <title>
      --print-seed      print "<style> <seed>" of each piece to stderr
      --list            list the styles
  -h, --help`;

// `p5art | head` closes the pipe early: stop quietly
process.stdout.on('error', (e) => process.exit(e.code === 'EPIPE' ? 0 : 1));

let v;
try {
  ({ values: v } = parseArgs({
    options: {
      style: { type: 'string', short: 's' },
      count: { type: 'string', short: 'n' },
      out: { type: 'string', short: 'o' },
      seed: { type: 'string' },
      size: { type: 'string' },
      width: { type: 'string' },
      height: { type: 'string' },
      fit: { type: 'string' },
      'keep-layout': { type: 'boolean' },
      background: { type: 'string', short: 'b' },
      title: { type: 'string' },
      mono: { type: 'boolean', short: 'm' },
      'print-seed': { type: 'boolean' },
      list: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  }));
} catch (e) {
  fail(e.message);
}

function fail(msg) {
  console.error(`p5art: ${msg}\nRun p5art --help for usage.`);
  process.exit(1);
}

if (v.help) {
  console.log(HELP);
  process.exit(0);
}
if (v.list) {
  for (const s of styles()) console.log(`${s.name.padEnd(28)} ${s.title.padEnd(28)} ${s.width}×${s.height}  (p5ycho/${s.source})`);
  console.log(`\n${STYLES.length} styles`);
  process.exit(0);
}

const count = Number(v.count ?? 1);
if (!Number.isInteger(count) || count < 1) fail('--count must be a positive integer');
if (v.seed !== undefined && count > 1) fail('--seed gives one piece; drop --count');
if (count > 1 && !v.out) fail('several pieces need --out <dir>');

const options = { style: v.style, seed: v.seed, title: v.title, mono: Boolean(v.mono), fit: v.fit };
if (v['keep-layout']) options.adapt = false;
if (v.size !== undefined) options.size = v.size === 'fluid' ? null : Number(v.size);
if (v.width !== undefined) options.width = Number(v.width);
if (v.height !== undefined) options.height = Number(v.height);
if (v.background !== undefined) options.background = v.background === 'none' ? null : v.background;

try {
  if (v.out) fs.mkdirSync(v.out, { recursive: true });
  for (let i = 0; i < count; i++) {
    const art = generate(options);
    if (v['print-seed']) console.error(`${art.style} ${art.seed}`);
    if (!v.out) {
      process.stdout.write(art.svg + '\n');
      continue;
    }
    const file = path.join(v.out, `${art.style}-${art.seed.replace(/[^\w.-]+/g, '_')}.svg`);
    fs.writeFileSync(file, art.svg);
  }
  if (v.out) console.error(`wrote ${count} piece${count === 1 ? '' : 's'} to ${v.out}`);
} catch (e) {
  fail(e.message);
}
