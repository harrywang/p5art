import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createArt, generate, styles, getStyle, STYLES, SKETCHES, renderSketch } from '../src/index.js';

const MB = 1024 * 1024;

test('every style renders a well-formed, deterministic SVG within budget', () => {
  for (const style of STYLES) {
    const a = createArt({ style, seed: 'test' });
    assert.match(a, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="[-\d. ]+" width="1000" height="1000"/, style);
    assert.ok(a.endsWith('</svg>'), style);
    assert.ok(!/NaN|undefined|Infinity/.test(a), `${style} has NaN/undefined`);
    assert.ok(a.length < 1.6 * MB, `${style} is ${(a.length / MB).toFixed(2)} MB`);
    assert.ok((a.match(/<path/g) || []).length > 0, `${style} drew nothing`);
    assert.equal(createArt({ style, seed: 'test' }), a, `${style} is not deterministic`);
  }
});

test('different seeds give different pieces', () => {
  for (const style of STYLES) {
    const seen = new Set(['a', 'b', 'c'].map((seed) => createArt({ style, seed })));
    assert.ok(seen.size >= 2, `${style} ignores the seed`);
  }
});

test('no seed means a new random piece each time, and generate() returns the seed to redo it', () => {
  const a = generate({ style: 'block-layouts' });
  const b = generate({ style: 'block-layouts' });
  assert.notEqual(a.seed, b.seed);
  assert.equal(createArt({ style: a.style, seed: a.seed }), a.svg);
});

test('a random style is picked from the seed', () => {
  assert.equal(generate({ seed: 'x' }).style, generate({ seed: 'x' }).style);
  const picked = new Set(Array.from({ length: 300 }, (_, i) => getStyle('random', `s${i}`).name));
  assert.ok(picked.size > STYLES.length / 2);
});

test('runs leave Math.random and console.log as they were', () => {
  const r = Math.random, l = console.log;
  createArt({ style: 'evolving-apparatus', seed: 1 });
  assert.equal(Math.random, r);
  assert.equal(console.log, l);
});

test('shape: a sketch draws for the output shape, keeping the side it says', () => {
  const head = (o) => createArt({ style: 'apparatus', seed: 1, ...o }).match(/<svg[^>]*>/)[0]; // canvas 2970 × 2100, adapt 'area'
  assert.match(head({}), /viewBox="0 0 2497 2497" width="1000" height="1000"/, 'a square canvas of the same area');
  assert.match(head({ width: 1600, height: 900 }), /viewBox="0 -0.06 3330 1873.13" width="1600" height="900"/);
  assert.match(head({ size: null }), /viewBox="0 0 2497 2497">/, 'fluid: no width/height');
  assert.doesNotMatch(createArt({ style: 'apparatus', seed: 1 }), /clipPath/, 'nothing to clip: the canvas is the frame');
  assert.equal(createArt({ style: 'apparatus', seed: 1, fit: 'none' }), createArt({ style: 'apparatus', seed: 1, fit: 'none', adapt: false }), "fit 'none' keeps the original canvas");
});

test('size and fit (adapt: false): a 1000 px square by default, whole piece, background extended', () => {
  const head = (o) => createArt({ style: 'apparatus', seed: 1, adapt: false, ...o }).match(/<svg[^>]*>/)[0]; // canvas 2970 × 2100
  const rect = (o) => createArt({ style: 'apparatus', seed: 1, adapt: false, ...o }).match(/<rect [^>]*fill=[^>]*>/)[0]; // the background
  assert.match(head({}), /viewBox="0 -435 2970 2970" width="1000" height="1000"/);
  assert.match(rect({}), /x="0" y="-435" width="2970" height="2970"/, 'background fills the margin');
  assert.match(head({ fit: 'cover' }), /viewBox="435 0 2100 2100" width="1000" height="1000"/);
  assert.match(head({ fit: 'none' }), /viewBox="0 0 2970 2100" width="1000" height="707"/);
  assert.match(head({ fit: 'none', height: 300 }), /width="424" height="300"/);
  assert.match(head({ size: 256 }), /width="256" height="256"/);
  assert.match(head({ width: 1600, height: 900 }), /viewBox="-381.67 0 3733.33 2100" width="1600" height="900"/);
  assert.match(head({ size: null }), /viewBox="0 -435 2970 2970">/, 'fluid: no width/height');
  assert.match(head({ fit: 'none', width: 800, height: 800 }), /viewBox="0 0 2970 2100" width="800" height="800"/, 'both sides kept');
  assert.match(head({ size: undefined }), /width="1000" height="1000"/, 'undefined is the default, not fluid');
  const svg = createArt({ style: 'apparatus', seed: 1, adapt: false });
  assert.match(svg, /<clipPath id="([^"]+)"><rect width="2970" height="2100"\/><\/clipPath>.*<g clip-path="url\(#\1\)">/, 'drawing clipped to the canvas');
  assert.doesNotMatch(createArt({ style: 'apparatus', seed: 1, fit: 'none' }), /clipPath/);
  assert.throws(() => createArt({ style: 'apparatus', fit: 'stretch' }), /fit must be/);
  assert.throws(() => createArt({ style: 'apparatus', size: -5 }), /size must be/);
});

test('options: background, title, idPrefix', () => {
  const svg = createArt({ style: 'block-layouts', seed: 1, background: '#123', title: 'Hi <there>', idPrefix: 'zz' });
  assert.match(svg, /<rect [^>]*fill="#123"\/>/);
  assert.match(svg, /<title>Hi &lt;there&gt;<\/title>/);
  assert.match(svg, /\.zz0\{/);
  assert.doesNotMatch(createArt({ style: 'apparatus', seed: 1, background: null }), /<rect [^>]*fill=/);
});

test('styles() lists every style with its canvas size', () => {
  const list = styles();
  assert.equal(list.length, STYLES.length);
  for (const s of list) assert.ok(s.width > 0 && s.height > 0 && s.title && s.source, s.name);
  assert.throws(() => createArt({ style: 'nope' }), /Unknown style/);
});

test('every sketch credits its p5ycho source', () => {
  for (const s of Object.values(SKETCHES)) assert.ok(s.source && s.title, s.name);
});

test('CLI: --list, a seeded piece, and errors', () => {
  const cli = (...args) => execFileSync('node', ['bin/p5art.js', ...args], { cwd: new URL('..', import.meta.url) }).toString();
  assert.match(cli('--list'), new RegExp(`${STYLES.length} styles`));
  const svg = cli('-s', 'apparatus', '--seed', 'cli');
  assert.equal(svg.trim(), createArt({ style: 'apparatus', seed: 'cli' }));
  assert.throws(() => cli('-s', 'nope'), /Unknown style/);
  assert.throws(() => cli('-n', '3'), /need --out/);
  assert.match(cli('-s', 'apparatus', '--seed', 'x', '--size', '300', '--fit', 'cover', '--keep-layout'), /viewBox="435 0 2100 2100" width="300" height="300"/);
  assert.doesNotMatch(cli('-s', 'apparatus', '--seed', 'x', '--size', 'fluid'), /<svg[^>]* width=/);
});

test('renderSketch runs your own p5-style sketch (through the package name)', async () => {
  const { renderSketch } = await import('p5art');
  const mine = (p) => {
    p.setup = () => { p.createCanvas(200, 100); p.background(240); p.noStroke(); };
    p.draw = () => { p.fill(p.random(255), 0, 0); p.circle(p.random(200), p.random(100), 10); };
  };
  const svg = renderSketch(mine, { seed: 'm', frames: 30 });
  assert.match(svg, /viewBox="0 -50 200 200" width="1000" height="1000"/);
  assert.match(renderSketch(mine, { seed: 'm', fit: 'none', size: 200 }), /viewBox="0 0 200 100" width="200" height="100"/);
  assert.equal((svg.match(/<path/g) || []).length, 30);
  assert.equal(renderSketch(mine, { seed: 'm', frames: 30 }), svg);
});

test('known seeds are stable across releases', async () => {
  // If this fails, saved style + seed pairs would draw differently: bump the minor version and update.
  const { createHash } = await import('node:crypto');
  const h = (style) => createHash('sha256').update(createArt({ style, seed: 'alice' })).digest('hex').slice(0, 12);
  assert.deepEqual(
    { apparatus: h('apparatus'), topographic: h('topographic-map'), trunk: h('melting-trunk') },
    PINNED,
  );
});

test('mono: the same piece in grays only', () => {
  const colour = createArt({ style: 'tectonic', seed: 'm' });
  const mono = createArt({ style: 'tectonic', seed: 'm', mono: true });
  const hexes = (svg) => [...svg.matchAll(/#([0-9a-f]{3}|[0-9a-f]{6})\b/g)].map((m) => m[1]);
  assert.ok(hexes(colour).some((h) => !(h.length === 3 ? h[0] === h[1] && h[1] === h[2] : h.slice(0, 2) === h.slice(2, 4) && h.slice(2, 4) === h.slice(4))));
  for (const h of hexes(mono)) {
    const [r, g, b] = h.length === 3 ? [...h] : [h.slice(0, 2), h.slice(2, 4), h.slice(4)];
    assert.ok(r === g && g === b, `#${h} is not gray`);
  }
  assert.equal(colour.match(/<path/g).length, mono.match(/<path/g).length, 'same shapes');
  assert.match(createArt({ style: 'apparatus', seed: 1, mono: true, background: '#ff0000' }), /fill="#363636"/);
});

const PINNED = {"apparatus":"44d2069bac11","topographic":"269e6eedcfdd","trunk":"0ffb0b880fcb"};

test('escaping and limits', () => {
  const svg = createArt({ style: 'block-layouts', seed: 1, background: 'red" onload="x' });
  assert.doesNotMatch(svg, /onload="x/, 'background is escaped');
  assert.equal(createArt({ style: 'apparatus', seed: 1, background: undefined }), createArt({ style: 'apparatus', seed: 1 }));
  assert.throws(() => createArt({ style: 'block-layouts', idPrefix: 'a"><x' }), /idPrefix/);
  const flood = (where) => (p) => {
    const draw = () => { for (let i = 0; i < 400100; i++) p.rect(0, 0, 1, 1); p.noLoop(); };
    p.setup = () => { p.createCanvas(10, 10); if (where === 'setup') draw(); };
    if (where === 'draw') p.draw = draw;
  };
  assert.throws(() => renderSketch(flood('setup')), /marks/, 'limit holds in setup()');
  assert.throws(() => renderSketch(flood('draw')), /marks/, 'limit holds with noLoop()');
});

test('p5 semantics: int, negative rects, mirrored shapes, square points, translucent background', () => {
  let ints;
  renderSketch((p) => { p.setup = () => { p.createCanvas(10, 10); ints = [p.int(5e-7), p.int(-3.7), p.int('42')]; }; });
  assert.deepEqual(ints, [0, -3, 42]);
  const one = (draw, o) => renderSketch((p) => { p.setup = () => { p.createCanvas(300, 300); draw(p); }; }, o);
  const solid = (p) => { p.noStroke(); p.fill(0); };
  assert.equal((one((p) => { solid(p); p.rect(100, 100, 50, 50); p.rect(150, 150, -50, -50); }).match(/M100 100h50v50h-50Z/g) || []).length, 2, 'negative size flips the corner');
  // a mirrored rect is drawn backwards, so it winds like the first and merging leaves no hole
  assert.match(one((p) => { solid(p); p.rect(0, 0, 50, 50); p.scale(-1, 1); p.rect(-150, 0, 50, 50); }), /d="M0 0h50v50h-50ZM150 50h-50v-50h50Z"/);
  assert.match(one((p) => { p.stroke(0); p.strokeCap(p.SQUARE); p.strokeWeight(10); p.point(50, 50); }), /d="M45 50h10"/);
  const trail = renderSketch((p) => {
    p.setup = () => p.createCanvas(100, 100);
    p.draw = () => { p.background(0, 20); p.fill(255); p.circle(p.frameCount * 10, 50, 4); };
  }, { frames: 5 });
  assert.equal((trail.match(/A2 2/g) || []).length, 10, 'earlier frames stay under a translucent background');
});
