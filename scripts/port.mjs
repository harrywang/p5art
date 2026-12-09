#!/usr/bin/env node
/**
 * Re-port the p5ycho sketches into src/sketches/: node scripts/port.mjs <p5ycho dir>
 * Each sketch is copied nearly verbatim: the p5 instance function becomes
 * `function sketch(p, p5)`, `new p5(sketch)` is dropped, local imports point
 * at src/sketches/lib/, and an export line adds the style's name and how many
 * frames of draw() to run. Edits beyond that live in PATCHES below.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createContext } from '../src/p5.js';

const SRC = process.argv[2] ?? '../p5ycho';
const ONLY = process.argv.slice(3); // port only these sources (index.js is left alone)
const OUT = new URL('../src/sketches/', import.meta.url).pathname;

// source folder, style name, title, frames of draw() (ignored once a sketch calls noLoop)
export const LIST = [
  ['apparat', 'apparatus', 'Apparatus', 1],
  ['apparat2', 'evolving-apparatus', 'Evolving Apparatus', 1],
  ['apparat3', 'apparatus-grid', 'Apparatus Grid', 1],
  ['apparat4', 'space-invaders', 'Space Invaders', 1],
  ['hypo', 'hypotrochoids', 'Hypotrochoids', 60],
  ['hypo2', 'polygonal-hypotrochoids', 'Polygonal Hypotrochoids', 60],
  ['hypo3', 'hypotrochoids-3', 'Hypotrochoids 3', 60],
  ['hypo4', 'hypotrochoids-4', 'Hypotrochoids 4', 60],
  ['blocks', 'block-layouts', 'Block Layouts', 1],
  ['blocks2', 'block-layouts-2', 'Block Layouts 2', 1],
  ['blocks3', 'gradient-block-grid', 'Gradient Block Grid', 1],
  ['block-waves', 'block-waves', 'Block Waves', 1],
  ['colonization', 'space-colonization', 'Space Colonization', 200],
  ['layout', 'comic-book-layouts', 'Comic Book Layouts', 1],
  ['layout2', 'comic-book-layout-grid', 'Comic Book Layout Grid', 1],
  ['patchwork', 'random-patchwork', 'Random Patchwork', 1],
  ['patchwork2', 'pattern-patchwork', 'Pattern Patchwork', 1],
  ['patchwork3', 'mixed-patchwork', 'Mixed Patchwork', 1],
  ['patchwork4', 'section-patchwork', 'Section Patchwork', 1],
  ['topography', 'topographic-map', 'Topographic Map', 1],
  ['interpolate', 'color-interpolation', 'Color Interpolation', 1],
  ['topology', 'perlin-topology', 'Perlin Topology', 1],
  ['topology2', 'perlin-tangles', 'Perlin Tangles', 1],
  ['topology3', 'perlin-topology-2', 'Perlin Topology 2', 1],
  ['topology4', 'perlin-topology-3', 'Perlin Topology 3', 1],
  ['topology5', 'paper-loops', 'Paper Loops', 1],
  ['trace', 'pencil-trace', 'Pencil Trace', 1],
  ['trace2', 'symmetric-trace', 'Symmetric Trace', 1],
  ['trace3', 'plain-trace', 'Plain Trace', 1],
  ['trace4', 'hill-trace', 'Hill Trace', 1],
  ['trace5', 'chalk-trace', 'Chalk Trace', 1],
  ['weave', 'weave-pattern', 'Weave Pattern', 1],
  ['weave2', 'weave-pattern-2', 'Weave Pattern 2', 1],
  ['tectonic', 'tectonic', 'Tectonic', 1],
  ['tectonic2', 'tectonic-wide', 'Tectonic Wide', 1],
  ['growth', 'space-filling-tree', 'Space-Filling Tree', 1],
  ['growth2', 'depth-first-flower', 'Depth-First Flower', 1],
  ['growth3', 'breadth-first-flower', 'Breadth-First Flower', 1],
  ['growth4', 'flower-grid', 'Flower Grid', 1],
  ['horizon', 'gaussian-landslide', 'Gaussian Landslide', 1],
  ['horizon2', 'gaussian-watercolor', 'Gaussian Watercolor', 1],
  ['horizon3', 'gaussian-landscape', 'Gaussian Landscape', 1],
  ['horizon4', 'gaussian-landscape-print', 'Gaussian Landscape Print', 1],
  ['voronoi', 'voronoi-dish', 'Voronoi Dish', 1],
  ['voronoi2', 'voronoi-network', 'Voronoi Network', 1],
  ['stripes', 'revolving-sphere', 'Revolving Sphere', 1],
  ['stripes2', 'stripe-sphere', 'Stripe Sphere', 1],
  ['stripesbw', 'black-sphere', 'Black Sphere', 1],
  ['fractured_square', 'fractured-square', 'Fractured Square', 1],
  ['fractured_square2', 'black-squares', 'Black Squares', 1],
  ['blanket', 'noise-blanket', 'Noise Blanket', 1],
  ['blanket2', 'radial-blanket', 'Radial Blanket', 1],
  ['blanket3', 'color-blanket', 'Color Blanket', 1],
  ['grid', 'organic-grid', 'Organic Grid', 1],
  ['grid2', 'color-grid', 'Color Grid', 1],
  ['trunk', 'melting-trunk', 'Melting Trunk', 1],
  ['trunk2', 'random-trunk', 'Random Trunk', 1],
  ['trunk3', 'color-rings', 'Color Rings', 1],
  ['smokerings', 'floating-ribbon', 'Floating Ribbon', 1],
  ['random_shapes', 'random-shapes', 'Random Shapes', 1],
  ['lindenmayer', 'lindenmayer-systems', 'Lindenmayer Systems', 1],
];

// Per-sketch overrides live in scripts/patches/<source>.mjs:
//   export default { frames: 300, adapt: 'height', patches: [[from, to], [from, to, 'all'], ...], exclude: 'why it is left out' }
// adapt: how the canvas reshapes to the output's aspect ('height' | 'width' | 'area' keep that
// side of the original), or false (default) when the layout is fixed and `fit` must letterbox/crop.
// A patch replaces the first match, or every match with 'all'.
// frames replaces the LIST value; each patch's `from` must occur in the source.
const PATCH_DIR = new URL('./patches/', import.meta.url).pathname;
async function overrides(src) {
  const file = path.join(PATCH_DIR, `${src}.mjs`);
  return fs.existsSync(file) ? (await import(file + `?t=${Date.now()}`)).default : {};
}

const ident = (name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase()).replace(/^(\d)/, '_$1');

fs.mkdirSync(path.join(OUT, 'lib'), { recursive: true });
fs.copyFileSync(path.join(SRC, 'utils/elementsjs/index.js'), path.join(OUT, 'lib/elements.js'));
const imports = [];
const excluded = [];
for (const [src, name, title, defaultFrames] of LIST) {
  if (ONLY.length && !ONLY.includes(src)) continue; // index.js is not rewritten in this mode
  const o = await overrides(src);
  if (o.exclude) { excluded.push([src, title, o.exclude]); continue; }
  const frames = o.frames ?? defaultFrames;
  let code = fs.readFileSync(path.join(SRC, src, 'sketch.js'), 'utf8');
  code = code.replace(/^(let|var) sketch = function ?\(p\) \{/m, 'function sketch(p, p5) {');
  code = code.replace(/^\s*new p5\(sketch[^)]*\);?\s*$/m, '');
  code = code.replace("from '../utils/elementsjs/index.js'", "from './lib/elements.js'");
  if (code.includes("from './logic.js'")) {
    const lib = `lib/${src}-logic.js`;
    fs.copyFileSync(path.join(SRC, src, 'logic.js'), path.join(OUT, lib));
    code = code.replace("from './logic.js'", `from './${lib}'`);
  }
  for (const [a, b, mode] of o.patches ?? []) {
    if (!code.includes(a)) throw new Error(`${src}: patch target not found: ${a}`);
    code = mode === 'all' ? code.replaceAll(a, b) : code.replace(a, b);
  }
  if (!code.includes('function sketch(p, p5)')) throw new Error(`${src}: no sketch function`);
  const head = `// Ported from p5ycho/${src} ("${title}") by Kjetil Midtgarden Golid, MIT licence.\n// Generated by scripts/port.mjs; edit PATCHES there rather than this file.\n`;
  const file = path.join(OUT, `${name}.js`);
  const write = (size) =>
    fs.writeFileSync(
      file,
      `${head}${code.trimEnd()}\n\nexport default { name: '${name}', title: '${title}', source: '${src}', ${size}frames: ${frames}, adapt: ${JSON.stringify(o.adapt ?? false)}, sketch };\n`,
    );
  write('');
  // run setup() once to record the canvas size, so listing styles is instant
  try {
    const def = (await import(`${file}?t=${Date.now()}`)).default;
    const { p, p5 } = createContext('size');
    const log = console.log;
    console.log = () => {};
    try { def.sketch(p, p5); p.setup?.(); } finally { console.log = log; }
    write(`width: ${p.width}, height: ${p.height}, `);
  } catch (e) {
    console.error(`${src}: could not measure the canvas (${e.message})`);
  }
  imports.push([ident(name), name]);
}
if (ONLY.length) process.exit(0);
for (const f of fs.readdirSync(OUT)) // drop sketches that are now excluded
  if (f.endsWith('.js') && f !== 'index.js' && !imports.some(([, n]) => `${n}.js` === f)) fs.rmSync(path.join(OUT, f));
fs.writeFileSync(
  path.join(OUT, 'excluded.json'),
  JSON.stringify(excluded.map(([source, title, reason]) => ({ source, title, reason })), null, 2) + '\n',
);
fs.writeFileSync(
  path.join(OUT, 'index.js'),
  '// Generated by scripts/port.mjs.\n' +
    imports.map(([id, n]) => `import ${id} from './${n}.js';`).join('\n') +
    `\n\n/** Every ported sketch, keyed by style name, in gallery order. */\nexport const SKETCHES = Object.fromEntries(\n  [${imports.map(([id]) => id).join(', ')}].map((s) => [s.name, s]),\n);\n`,
);
console.log(`ported ${imports.length} sketches, excluded ${excluded.length}`);
