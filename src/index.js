import { createContext, parseColor } from './p5.js';
import { toSVG } from './svg.js';
import { hashSeed } from './random.js';
import { SKETCHES } from './sketches/index.js';

export { SKETCHES };

/** Names of every style, in gallery order. */
export const STYLES = Object.keys(SKETCHES);

/** Refuse to write SVGs with more marks than this (a runaway sketch). */
const MAX_MARKS = 400000;

function randomSeed() {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return Array.from(c.getRandomValues(new Uint32Array(2)), (n) => n.toString(36)).join('');
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

/**
 * Run fn with Math.random pointed at the sketch's seeded stream (a few
 * sketches call it directly) and console.log muted (some sketches log, which
 * would corrupt SVG written to stdout).
 */
function sandboxed(p, fn) {
  const mathRandom = Math.random, log = console.log;
  Math.random = () => p.random();
  console.log = () => {};
  try {
    return fn();
  } finally {
    Math.random = mathRandom;
    console.log = log;
  }
}

/** Look up a style by name; with no name or 'random', pick one from the seed. */
export function getStyle(name, seed = randomSeed()) {
  if (name == null || name === 'random') return SKETCHES[STYLES[hashSeed(`style|${seed}`) % STYLES.length]];
  const s = SKETCHES[name];
  if (!s) throw new Error(`Unknown style "${name}". Styles: ${STYLES.join(', ')}`);
  return s;
}

/**
 * Run a sketch and return its SVG string.
 *
 * @param {object} [options]
 * @param {string} [options.style] style name from STYLES, or 'random' (default)
 * @param {string|number} [options.seed] same seed + same style = same SVG; omitted = random
 * @param {number|null} [options.size] output width and height in px (default 1000, a square);
 *        null leaves them out, so CSS decides (the viewBox keeps the shape)
 * @param {number} [options.width] output width in px (overrides size)
 * @param {number} [options.height] output height in px (overrides size)
 * @param {'contain'|'cover'|'none'} [options.fit] how the sketch's canvas fills that box:
 *        'contain' (default) shows all of it, extending its background; 'cover' fills
 *        the box and crops the edges; 'none' keeps the sketch's own shape
 * @param {string|null} [options.background] override the sketch's background colour; null = transparent
 * @param {string} [options.title] accessible <title>
 * @param {string} [options.idPrefix] CSS class prefix (default derived from style + seed)
 * @param {boolean} [options.mono] black and white: every colour becomes the gray of the same brightness
 * @param {boolean} [options.adapt] draw natively at the output's shape (default true) where the
 *        sketch supports it; false keeps the sketch's own canvas and applies `fit`
 */
export function createArt(options = {}) {
  return generate(options).svg;
}

/**
 * Like createArt, but also returns the style and seed that were used, so a
 * random piece can be made again: generate() → { style, seed, svg }.
 */
export function generate(options = {}) {
  const seed = options.seed == null ? randomSeed() : String(options.seed);
  const def = getStyle(options.style, seed);
  return { style: def.name, seed, svg: run(def, seed, options) };
}

/**
 * Run your own p5-style sketch into SVG with the same recorder:
 *
 *   renderSketch((p) => {
 *     p.setup = () => { p.createCanvas(400, 400); p.background(240); };
 *     p.draw = () => { p.circle(p.random(400), p.random(400), 20); };
 *   }, { seed: 'mine', frames: 50 });
 *
 * `sketch` is a function (p, p5) => void, as in p5's instance mode. Options are
 * createArt's (seed, size, width, height, fit, background, mono, ...) plus `frames`: how many
 * times to call draw() (default 1; noLoop() stops early).
 */
export function renderSketch(sketch, options = {}) {
  if (typeof sketch !== 'function') throw new Error('renderSketch needs a function (p, p5) => { ... }');
  const seed = options.seed == null ? randomSeed() : String(options.seed);
  return run({ name: 'sketch', sketch, frames: options.frames ?? 1 }, seed, options);
}

/** Every piece is a 1000 × 1000 square unless the options say otherwise. */
export const DEFAULT_SIZE = 1000;
const FITS = ['contain', 'cover', 'none'];

function outputBox(width, height, options) {
  const fit = options.fit ?? 'contain';
  if (!FITS.includes(fit)) throw new Error(`fit must be one of ${FITS.join(', ')}`);
  const size = options.size !== undefined ? options.size : DEFAULT_SIZE; // null: fluid
  for (const k of ['size', 'width', 'height'])
    if (options[k] != null && !(Number(options[k]) > 0)) throw new Error(`${k} must be a positive number`);
  let w = options.width ?? size, h = options.height ?? size;
  if (fit === 'none') {
    // the sketch's own shape: one given side sets the other (both given: that box, letterboxed)
    if (options.width == null && options.height != null) w = (h * width) / height;
    else if (options.height == null && w != null) h = (w * height) / width;
    return { outWidth: w && Math.round(w), outHeight: h && Math.round(h), fit };
  }
  if (w == null && h == null) return { aspect: 1, fit }; // fluid square
  if (w == null) w = h;
  if (h == null) h = w;
  return { outWidth: Math.round(w), outHeight: Math.round(h), aspect: w / h, fit };
}

/**
 * How a sketch's canvas changes shape to the output's aspect ratio. Each
 * sketch says which side of its original canvas to keep (scripts/patches/*.mjs,
 * `adapt`): 'height', 'width' or 'area'; false means its layout is fixed, so
 * it keeps its canvas and `fit` letterboxes or crops it instead.
 */
function reshape(keep, aspect) {
  return (w, h) => {
    if (Math.abs(w / h - aspect) < 1e-9) return [w, h];
    if (keep === 'height') return [Math.round(h * aspect), h];
    if (keep === 'width') return [w, Math.round(w / aspect)];
    const W = Math.sqrt(w * h * aspect); // 'area'
    return [Math.round(W), Math.round(W / aspect)];
  };
}

function run(def, seed, options) {
  const box = outputBox(def.width ?? 1, def.height ?? 1, options);
  const adapt = options.adapt !== false && def.adapt && box.aspect ? reshape(def.adapt, box.aspect) : null;
  const ctx = createContext(`${def.name}|${seed}`, { canvas: adapt, maxMarks: MAX_MARKS, name: def.name });
  const { p, p5 } = ctx;

  sandboxed(p, () => {
    def.sketch(p, p5);
    p.setup?.();
    const frames = def.frames ?? 1;
    for (let i = 0; i < frames && p.draw; i++) {
      p.frameCount = i + 1;
      ctx.resetFrame();
      p.draw();
      if (!ctx.looping) break;
    }
  });

  let background =
    options.background !== undefined ? options.background : ctx.background ? ctx.background.hex() : (def.background ?? null);
  if (options.mono && background) {
    // gray the sketch's background, and a colour you pass if it parses (other CSS colours pass through)
    try { background = parseColor(background).gray().hex(); } catch {}
  }
  const prefix = options.idPrefix ?? `a${hashSeed(`${def.name}|${seed}`).toString(36)}-`;
  if (!/^[A-Za-z_][\w-]*$/.test(prefix)) throw new Error('idPrefix must start with a letter or _ and hold only letters, digits, _ and -');
  // an adapted sketch drew at the output's shape: its own p.width × p.height
  const width = adapt ? p.width : (def.width ?? p.width), height = adapt ? p.height : (def.height ?? p.height);
  return toSVG(ctx, { width, height, ...outputBox(width, height, options),
    background,
    title: options.title,
    prefix,
    mono: Boolean(options.mono),
  });
}

const sizes = new Map();
/** Canvas size of a style: stored by scripts/port.mjs, else found by running setup() once. */
function canvasSize(def) {
  if (def.width && def.height) return { width: def.width, height: def.height };
  if (!sizes.has(def.name)) {
    const { p, p5 } = createContext(`${def.name}|size`);
    sandboxed(p, () => {
      def.sketch(p, p5);
      p.setup?.();
    });
    sizes.set(def.name, { width: def.width ?? p.width, height: def.height ?? p.height });
  }
  return sizes.get(def.name);
}

/** Short description of every style: name, title, original sketch folder and canvas size. */
export function styles() {
  return STYLES.map((n) => {
    const { name, title, source } = SKETCHES[n];
    return { name, title, source, ...canvasSize(SKETCHES[n]) };
  });
}
