/**
 * A small p5.js-compatible drawing context that records shapes as SVG.
 *
 * It implements the part of the p5 API that the ported sketches use, with
 * p5's defaults (round stroke caps, miter joins, CORNER rects, CENTER
 * ellipses, RGB colour 0–255). Every random source is seeded, so the same
 * seed always produces the same SVG. Transforms are baked into the
 * coordinates, so the output is flat paths with no nested groups.
 */
import { rng } from './random.js';
import { createNoise } from './noise.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- colour

const NAMED = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff',
  yellow: '#ffff00', orange: '#ffa500', purple: '#800080', gray: '#808080', grey: '#808080',
};

class Color {
  constructor(r, g, b, a = 1) {
    this.r = r; this.g = g; this.b = b; this.a = a; // r, g, b 0–255; a 0–1
  }
  get levels() { return [this.r, this.g, this.b, Math.round(this.a * 255)]; }
  setAlpha(a) { this.a = clamp(a / 255, 0, 1); return this; }
  toString() { return `rgba(${Math.round(this.r)},${Math.round(this.g)},${Math.round(this.b)},${this.a})`; }
  /** Black-and-white copy: the gray of the same brightness (Rec. 709 luma). */
  gray() {
    const y = 0.2126 * this.r + 0.7152 * this.g + 0.0722 * this.b;
    return new Color(y, y, y, this.a);
  }
  hex() {
    const h = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
    const s = `#${h(this.r)}${h(this.g)}${h(this.b)}`;
    return s[1] === s[2] && s[3] === s[4] && s[5] === s[6] ? `#${s[1]}${s[3]}${s[5]}` : s;
  }
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function parseString(str) {
  let s = str.trim().toLowerCase();
  if (NAMED[s]) s = NAMED[s];
  let m;
  if ((m = s.match(/^#([0-9a-f]{3,8})$/))) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return new Color(n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1);
  }
  if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
    const [r, g, b, a = 1] = m[1].split(',').map(Number);
    return new Color(r, g, b, a);
  }
  throw new Error(`Unsupported colour "${str}"`);
}

function hsbToRgb(h, s, v) {
  // h 0–360, s and v 0–1
  h = ((h % 360) + 360) % 360 / 60;
  const c = v * s, x = c * (1 - Math.abs((h % 2) - 1)), m = v - c;
  const [r, g, b] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function hslToRgb(h, s, l) {
  const v = l + s * Math.min(l, 1 - l);
  return hsbToRgb(h, v === 0 ? 0 : 2 * (1 - l / v), v);
}

// ---------------------------------------------------------------- vectors

function makeVector() {
  class Vector {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) {
      if (x instanceof Vector) return this.set(x.x, x.y, x.z);
      this.x = x ?? this.x; this.y = y ?? this.y; this.z = z ?? this.z; return this;
    }
    copy() { return new Vector(this.x, this.y, this.z); }
    add(x, y = 0, z = 0) { if (x instanceof Vector) ({ x, y, z } = x); this.x += x; this.y += y; this.z += z; return this; }
    sub(x, y = 0, z = 0) { if (x instanceof Vector) ({ x, y, z } = x); this.x -= x; this.y -= y; this.z -= z; return this; }
    mult(n) { this.x *= n; this.y *= n; this.z *= n; return this; }
    div(n) { this.x /= n; this.y /= n; this.z /= n; return this; }
    magSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    mag() { return Math.sqrt(this.magSq()); }
    normalize() { const m = this.mag(); return m ? this.div(m) : this; }
    setMag(n) { return this.normalize().mult(n); }
    limit(n) { const m = this.mag(); return m > n ? this.mult(n / m) : this; }
    heading() { return Math.atan2(this.y, this.x); }
    rotate(a) {
      const h = this.heading() + a, m = Math.hypot(this.x, this.y);
      this.x = Math.cos(h) * m; this.y = Math.sin(h) * m; return this;
    }
    dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
    cross(v) { return new Vector(this.y * v.z - this.z * v.y, this.z * v.x - this.x * v.z, this.x * v.y - this.y * v.x); }
    dist(v) {
      const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
    array() { return [this.x, this.y, this.z]; }
    angleBetween(v) { return Math.acos(clamp(this.dot(v) / (this.mag() * v.mag()), -1, 1)); }
    static fromAngle(a, len = 1) { return new Vector(Math.cos(a) * len, Math.sin(a) * len, 0); }
    static dist(a, b) { return a.dist(b); }
    static add(a, b) { return a.copy().add(b); }
    static sub(a, b) { return a.copy().sub(b); }
    static mult(a, n) { return a.copy().mult(n); }
    static div(a, n) { return a.copy().div(n); }
    static lerp(a, b, t) { return a.copy().lerp(b, t); }
    static dot(a, b) { return a.dot(b); }
    static cross(a, b) { return a.cross(b); }
    static angleBetween(a, b) { return a.angleBetween(b); }
  }
  return Vector;
}

// ---------------------------------------------------------------- numbers

const fmt = (n) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};

const BLEND = {
  blend: null, multiply: 'multiply', overlay: 'overlay', darkest: 'darken', lightest: 'lighten',
  screen: 'screen', 'soft-light': 'soft-light', 'hard-light': 'hard-light', difference: 'difference',
  exclusion: 'exclusion', add: 'plus-lighter', burn: 'color-burn', dodge: 'color-dodge',
};

/**
 * Create a drawing context. `seed` drives p.random, p.randomGaussian,
 * p.noise and p.shuffle. Returns { p, p5 } where p5 holds p5.Vector, for
 * sketches that use the p5 global.
 */
/** Parse a CSS colour string the way p5 does (hex, rgb(), rgba(), a few names). */
export function parseColor(str) {
  return parseString(str);
}

/**
 * @param {string} seed
 * @param {object} [opts]
 * @param {(w: number, h: number) => [number, number]} [opts.canvas] reshapes the size a
 *        sketch asks createCanvas() for, so it draws natively at the output's shape
 */
export function createContext(seed, opts = {}) {
  let random = rng(`random|${seed}`);
  const noise = createNoise(rng(`noise|${seed}`));
  let gaussSpare = null;

  const Vector = makeVector();
  const p5 = { Vector };

  // drawing state
  let matrix = [1, 0, 0, 1, 0, 0];
  let style;
  const resetStyle = () => {
    style = {
      fill: new Color(255, 255, 255), stroke: new Color(0, 0, 0), weight: 1, cap: 'round', join: 'miter',
      blend: null, rectMode: 'corner', ellipseMode: 'center', colorMode: 'rgb', maxes: [255, 255, 255, 255],
    };
  };
  resetStyle();
  const stack = [];
  let shape = null; // beginShape state

  // output
  const marks = [];
  const maxMarks = opts.maxMarks ?? Infinity;
  let background = null;
  let looping = true;

  const p = {
    // constants
    PI: Math.PI, TWO_PI: TAU, TAU, HALF_PI: Math.PI / 2, QUARTER_PI: Math.PI / 4,
    CLOSE: 'close', RGB: 'rgb', HSB: 'hsb', HSL: 'hsl',
    ROUND: 'round', SQUARE: 'butt', PROJECT: 'square', MITER: 'miter', BEVEL: 'bevel',
    CORNER: 'corner', CORNERS: 'corners', CENTER: 'center', RADIUS: 'radius',
    OPEN: 'open', CHORD: 'chord', PIE: 'pie',
    POINTS: 'points', LINES: 'lines', TRIANGLES: 'triangles', TRIANGLE_FAN: 'triangle_fan',
    TRIANGLE_STRIP: 'triangle_strip', QUADS: 'quads', QUAD_STRIP: 'quad_strip',
    BLEND: 'blend', ADD: 'add', MULTIPLY: 'multiply', OVERLAY: 'overlay', DARKEST: 'darkest',
    LIGHTEST: 'lightest', SCREEN: 'screen', SOFT_LIGHT: 'soft-light', HARD_LIGHT: 'hard-light',
    DIFFERENCE: 'difference', EXCLUSION: 'exclusion', BURN: 'burn', DODGE: 'dodge',
    width: 100, height: 100, frameCount: 0, keyCode: 0, mouseX: 0, mouseY: 0,
    windowWidth: 1000, windowHeight: 1000,
  };

  // ---------------------------------------------------- canvas and loop (no-ops where nothing is drawn)
  const style0 = { style: () => {}, parent: () => {}, id: () => {} };
  Object.assign(p, {
    createCanvas(w, h) {
      [w, h] = opts.canvas ? opts.canvas(w, h) : [w, h];
      p.width = w; p.height = h; return style0;
    },
    resizeCanvas(w, h) { p.width = w; p.height = h; },
    noLoop() { looping = false; },
    loop() { looping = true; },
    redraw() {},
    isLooping: () => looping,
    frameRate() {}, pixelDensity() {}, smooth() {}, noSmooth() {}, saveCanvas() {}, save() {},
    cursor() {}, noCursor() {},
  });

  // ---------------------------------------------------- maths
  Object.assign(p, {
    abs: Math.abs, ceil: Math.ceil, floor: Math.floor, round: Math.round, sqrt: Math.sqrt, pow: Math.pow,
    exp: Math.exp, log: Math.log, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin,
    acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
    min: (a, b, ...r) => (Array.isArray(a) ? Math.min(...a) : r.length ? Math.min(a, b, ...r) : a < b ? a : b),
    max: (a, b, ...r) => (Array.isArray(a) ? Math.max(...a) : r.length ? Math.max(a, b, ...r) : a > b ? a : b),
    sq: (n) => n * n,
    // p5 truncates numbers (parseInt would read 5e-7 as 5)
    int: (n) => (typeof n === 'number' ? Math.trunc(n) : parseInt(n, 10)),
    float: (n) => parseFloat(n),
    constrain: clamp,
    map(v, a, b, c, d, within) {
      const r = c + ((v - a) / (b - a)) * (d - c);
      return within ? (c < d ? clamp(r, c, d) : clamp(r, d, c)) : r;
    },
    norm: (v, a, b) => (v - a) / (b - a),
    lerp: (a, b, t) => a + (b - a) * t,
    dist: (...a) => (a.length === 4 ? Math.hypot(a[2] - a[0], a[3] - a[1]) : Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2])),
    mag: (x, y) => Math.hypot(x, y),
    radians: (d) => (d * Math.PI) / 180,
    degrees: (r) => (r * 180) / Math.PI,
    createVector: (x, y, z) => new Vector(x, y, z),
    arrayCopy(src, a, b, c, d) {
      if (b === undefined) { for (let i = 0; i < src.length; i++) a[i] = src[i]; return; }
      for (let i = 0; i < d; i++) b[c + i] = src[a + i];
    },
  });

  // ---------------------------------------------------- randomness
  Object.assign(p, {
    random(a, b) {
      const r = random();
      if (a === undefined) return r;
      if (Array.isArray(a)) return a[Math.floor(r * a.length)];
      if (b === undefined) return r * a;
      return a + r * (b - a);
    },
    randomSeed(s) { random = rng(`random|${s}`); gaussSpare = null; },
    randomGaussian(mean = 0, sd = 1) {
      let y;
      if (gaussSpare !== null) { y = gaussSpare; gaussSpare = null; }
      else {
        let x1, x2, w;
        do {
          x1 = random() * 2 - 1; x2 = random() * 2 - 1; w = x1 * x1 + x2 * x2;
        } while (w >= 1 || w === 0);
        w = Math.sqrt((-2 * Math.log(w)) / w);
        y = x1 * w; gaussSpare = x2 * w;
      }
      return y * sd + mean;
    },
    shuffle(arr, modify) {
      const a = modify ? arr : arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    noise: (x, y, z) => noise(x, y, z),
    noiseDetail: (lod, falloff) => noise.detail(lod, falloff),
    noiseSeed: (s) => noise.seed(rng(`noise|${s}`)),
  });

  // ---------------------------------------------------- colour
  function toColor(args) {
    const [a, b, c, d] = args;
    if (a instanceof Color) return new Color(a.r, a.g, a.b, a.a);
    if (Array.isArray(a)) return toColor(a);
    if (typeof a === 'string') {
      const col = parseString(a);
      if (b !== undefined) col.a = clamp(b / style.maxes[3], 0, 1);
      return col;
    }
    const [m0, m1, m2, m3] = style.maxes;
    let r, g, bl, alpha;
    if (c === undefined) {
      // gray, optional alpha
      const v = a / (style.colorMode === 'rgb' ? m0 : m2);
      if (style.colorMode === 'rgb') r = g = bl = v * 255;
      else r = g = bl = v * 255;
      alpha = b === undefined ? 1 : b / m3;
    } else {
      alpha = d === undefined ? 1 : d / m3;
      if (style.colorMode === 'hsb') [r, g, bl] = hsbToRgb((a / m0) * 360, b / m1, c / m2);
      else if (style.colorMode === 'hsl') [r, g, bl] = hslToRgb((a / m0) * 360, b / m1, c / m2);
      else [r, g, bl] = [(a / m0) * 255, (b / m1) * 255, (c / m2) * 255];
    }
    return new Color(clamp(r, 0, 255), clamp(g, 0, 255), clamp(bl, 0, 255), clamp(alpha, 0, 1));
  }

  Object.assign(p, {
    color: (...a) => toColor(a),
    colorMode(mode, ...m) {
      style.colorMode = mode;
      const def = mode === 'rgb' ? [255, 255, 255, 255] : mode === 'hsb' ? [360, 100, 100, 1] : [360, 100, 100, 1];
      if (m.length === 1) style.maxes = [m[0], m[0], m[0], m[0]];
      else if (m.length >= 3) style.maxes = [m[0], m[1], m[2], m[3] ?? def[3]];
      else style.maxes = def;
    },
    lerpColor(c1, c2, t) {
      t = clamp(t, 0, 1);
      const l = (a, b) => a + (b - a) * t;
      return new Color(l(c1.r, c2.r), l(c1.g, c2.g), l(c1.b, c2.b), l(c1.a, c2.a));
    },
    red: (c) => toColor([c]).r,
    green: (c) => toColor([c]).g,
    blue: (c) => toColor([c]).b,
    alpha: (c) => toColor([c]).a * 255,
    fill: (...a) => { style.fill = toColor(a); },
    noFill: () => { style.fill = null; },
    stroke: (...a) => { style.stroke = toColor(a); },
    noStroke: () => { style.stroke = null; },
    strokeWeight: (w) => { style.weight = w; },
    strokeCap: (c) => { if (c) style.cap = c; },
    strokeJoin: (j) => { if (j) style.join = j; },
    blendMode: (m) => { style.blend = BLEND[m] ?? null; },
    rectMode: (m) => { style.rectMode = m; },
    ellipseMode: (m) => { style.ellipseMode = m; },
    background(...a) {
      if (a.length === 0 || a[0] === undefined) { marks.length = 0; return; }
      const c = toColor(a);
      if (c.a < 1 && (marks.length || background)) {
        // p5 paints a translucent background over the last frame (fading trails)
        box = null;
        emit(`M0 0h${fmt(p.width)}v${fmt(p.height)}h${fmt(-p.width)}Z`, { fill: c, stroke: null, kind: 'rect', blend: null });
        return;
      }
      marks.length = 0;
      background = c;
    },
    clear() { marks.length = 0; background = null; },
  });

  // ---------------------------------------------------- transforms
  // canvas ignores a transform with a non-finite argument; so do we
  const mul = (m, n) => (n.every(Number.isFinite) ? mul2(m, n) : m);
  const mul2 = ([a, b, c, d, e, f], [A, B, C, D, E, F]) => [
    a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f,
  ];
  const tx = (x, y) => [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]];
  const scaleOf = () => Math.sqrt(Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]));

  Object.assign(p, {
    translate(x, y) { matrix = mul(matrix, [1, 0, 0, 1, x, y]); },
    rotate(a) { matrix = mul(matrix, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    scale(x, y = x) { if (typeof x === 'object') ({ x, y } = x); matrix = mul(matrix, [x, 0, 0, y, 0, 0]); },
    shearX(a) { matrix = mul(matrix, [1, 0, Math.tan(a), 1, 0, 0]); },
    shearY(a) { matrix = mul(matrix, [1, Math.tan(a), 0, 1, 0, 0]); },
    applyMatrix(a, b, c, d, e, f) { matrix = mul(matrix, [a, b, c, d, e, f]); },
    resetMatrix() { matrix = [1, 0, 0, 1, 0, 0]; },
    push() { stack.push({ matrix, style: { ...style, maxes: [...style.maxes] } }); },
    pop() { const s = stack.pop(); if (s) ({ matrix, style } = s); },
  });

  // ---------------------------------------------------- shapes
  // A mark is one SVG path: d (already transformed), its paint, and whether
  // it may be merged with a neighbour of identical paint.
  // bounds of the path being built ([x0, y0, x1, y1] in canvas units), used to
  // drop marks that lie wholly off the canvas, which p5 would clip away
  let box = null;
  const grow = (x0, y0, x1 = x0, y1 = y0) => {
    if (!box) box = [x0, y0, x1, y1];
    else { box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], y0); box[2] = Math.max(box[2], x1); box[3] = Math.max(box[3], y1); }
  };

  function emit(d, { fill = style.fill, stroke = style.stroke, kind = 'shape', start, end, join = style.join, blend = style.blend } = {}) {
    const b = box;
    box = null;
    if (!fill && !stroke) return;
    if (d.includes('NaN') || d.includes('Infinity')) return; // canvas skips these silently
    const weight = stroke ? style.weight * scaleOf() : 0;
    if (stroke && weight <= 0 && !fill) return;
    const m = (stroke ? weight / 2 : 0) + 1;
    if (b && (b[2] < -m || b[3] < -m || b[0] > p.width + m || b[1] > p.height + m)) return;
    marks.push({
      d, kind, start, end,
      fill: fill && fill.a > 0 ? fill : null,
      stroke: stroke && stroke.a > 0 && weight > 0 ? stroke : null,
      weight, cap: style.cap, join, blend,
    });
    if (marks.length > maxMarks) throw new Error(`${opts.name ?? 'sketch'} drew over ${maxMarks} marks`);
  }

  // First point absolute, the rest relative (h/v when axis-aligned). Deltas
  // are taken between rounded absolute points, so rounding never drifts.
  const pathOf = (pts, close) => {
    // a mirror transform reverses winding: draw closed shapes backwards so every
    // fill winds the same way, and overlapping same-paint fills can merge safely
    if (close && matrix[0] * matrix[3] - matrix[1] * matrix[2] < 0) pts = [...pts].reverse();
    let d = '', px = 0, py = 0;
    for (let i = 0; i < pts.length; i++) {
      const [X, Y] = tx(pts[i][0], pts[i][1]);
      const x = Math.round(X * 100) / 100, y = Math.round(Y * 100) / 100;
      grow(x, y);
      if (!i) d = `M${fmt(x)} ${fmt(y)}`;
      else if (close && i === pts.length - 1 && x === Math.round(tx(pts[0][0], pts[0][1])[0] * 100) / 100 && y === Math.round(tx(pts[0][0], pts[0][1])[1] * 100) / 100) break;
      else {
        const dx = fmt(x - px), dy = fmt(y - py);
        d += dy === '0' ? `h${dx}` : dx === '0' ? `v${dy}` : `l${dx}${dy.startsWith('-') ? '' : ' '}${dy}`;
      }
      px = x; py = y;
    }
    return close ? d + 'Z' : d;
  };

  function polygon(pts, close = true, kind = 'shape') {
    if (pts.length < 2) return;
    emit(pathOf(pts, close), { kind });
  }

  function ellipsePath(cx, cy, w, h) {
    const rx = Math.abs(w) / 2, ry = Math.abs(h) / 2;
    if (rx === 0 || ry === 0) return null;
    const [a, b, c, d] = matrix;
    const similar = Math.abs(a - d) < 1e-9 && Math.abs(b + c) < 1e-9;
    if (!similar) {
      const n = 64, pts = [];
      for (let i = 0; i < n; i++) pts.push([cx + rx * Math.cos((i / n) * TAU), cy + ry * Math.sin((i / n) * TAU)]);
      return pathOf(pts, true);
    }
    const s = Math.hypot(a, b), rot = (Math.atan2(b, a) * 180) / Math.PI;
    const [x0, y0] = tx(cx - rx, cy), [x1, y1] = tx(cx + rx, cy);
    const R = `${fmt(rx * s)} ${fmt(ry * s)} ${fmt(rot)}`;
    const [X, Y] = tx(cx, cy), r = Math.max(rx, ry) * s;
    grow(X - r, Y - r, X + r, Y + r);
    return `M${fmt(x0)} ${fmt(y0)}A${R} 1 0 ${fmt(x1)} ${fmt(y1)}A${R} 1 0 ${fmt(x0)} ${fmt(y0)}Z`;
  }

  function ellipseBox(x, y, w, h) {
    switch (style.ellipseMode) {
      case 'corner': return [x + w / 2, y + h / 2, w, h];
      case 'corners': return [(x + w) / 2, (y + h) / 2, w - x, h - y];
      case 'radius': return [x, y, w * 2, h * 2];
      default: return [x, y, w, h];
    }
  }

  function rectBox(x, y, w, h) {
    switch (style.rectMode) {
      case 'center': return normRect(x - w / 2, y - h / 2, w, h);
      case 'corners': return [Math.min(x, w), Math.min(y, h), Math.abs(w - x), Math.abs(h - y)];
      case 'radius': return normRect(x - w, y - h, w * 2, h * 2);
      default: return normRect(x, y, w, h);
    }
  }
  // a negative width or height flips the corner, as in p5, and keeps the winding
  const normRect = (x, y, w, h) => [w < 0 ? x + w : x, h < 0 ? y + h : y, Math.abs(w), Math.abs(h)];

  Object.assign(p, {
    point(x, y) {
      if (typeof x === 'object') ({ x, y } = x);
      if (!style.stroke) return;
      const [X, Y] = tx(x, y);
      grow(X, Y);
      // a dot is a tiny capped segment; p5 draws a SQUARE-capped (butt) point as a square
      const r = style.cap === 'butt' ? (style.weight * scaleOf()) / 2 : 0;
      emit(`M${fmt(X - r)} ${fmt(Y)}h${r ? fmt(2 * r) : '0.01'}`, { fill: null, kind: 'stroke' });
    },
    line(x1, y1, x2, y2) {
      if (!style.stroke) return;
      const [a, b] = tx(x1, y1), [c, d] = tx(x2, y2);
      // separate round-capped lines meet round, so chained ones join round
      const join = style.cap === 'round' ? 'round' : style.join;
      emit(pathOf([[x1, y1], [x2, y2]], false), { fill: null, kind: 'stroke', start: [fmt(a), fmt(b)], end: [fmt(c), fmt(d)], join });
    },
    rect(x, y, w, h = w) {
      [x, y, w, h] = rectBox(x, y, w, h);
      polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, 'rect');
    },
    square(x, y, s) { p.rect(x, y, s, s); },
    triangle(x1, y1, x2, y2, x3, y3) { polygon([[x1, y1], [x2, y2], [x3, y3]]); },
    quad(x1, y1, x2, y2, x3, y3, x4, y4) { polygon([[x1, y1], [x2, y2], [x3, y3], [x4, y4]]); },
    ellipse(x, y, w, h = w) {
      [x, y, w, h] = ellipseBox(x, y, w, h);
      const d = ellipsePath(x, y, w, h);
      if (d) emit(d, { kind: 'ellipse' });
    },
    circle(x, y, d) { p.ellipse(x, y, d, d); },
    arc(x, y, w, h, start, stop, mode = 'open') {
      [x, y, w, h] = ellipseBox(x, y, w, h);
      while (stop < start) stop += TAU;
      if (stop - start >= TAU) return p.ellipse(x, y, w, h);
      const n = Math.max(4, Math.ceil(((stop - start) / TAU) * 64));
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = start + ((stop - start) * i) / n;
        pts.push([x + (w / 2) * Math.cos(t), y + (h / 2) * Math.sin(t)]);
      }
      if (mode === 'pie') emit(pathOf([[x, y], ...pts], true));
      else if (mode === 'chord') emit(pathOf(pts, true));
      else {
        if (style.fill) emit(pathOf([[x, y], ...pts], true), { stroke: null });
        if (style.stroke) emit(pathOf(pts, false), { fill: null, kind: 'stroke' });
      }
    },
    beginShape(kind) { shape = { kind, contours: [[]], current: 0 }; },
    vertex(x, y) {
      if (!shape) return;
      if (typeof x === 'object') ({ x, y } = x);
      shape.contours[shape.current].push([x, y]);
    },
    curveVertex(x, y) { p.vertex(x, y); },
    beginContour() { shape.contours.push([]); shape.current = shape.contours.length - 1; },
    endContour() { shape.current = 0; },
    endShape(mode) {
      if (!shape) return;
      const { kind, contours } = shape;
      shape = null;
      const pts = contours[0];
      if (kind === 'points') return pts.forEach(([x, y]) => p.point(x, y));
      if (kind === 'lines') {
        for (let i = 0; i + 1 < pts.length; i += 2) p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        return;
      }
      if (kind === 'triangles') { for (let i = 0; i + 2 < pts.length; i += 3) polygon(pts.slice(i, i + 3)); return; }
      if (kind === 'quads') { for (let i = 0; i + 3 < pts.length; i += 4) polygon(pts.slice(i, i + 4)); return; }
      if (kind === 'triangle_strip') { for (let i = 0; i + 2 < pts.length; i++) polygon(pts.slice(i, i + 3)); return; }
      if (kind === 'triangle_fan') { for (let i = 1; i + 1 < pts.length; i++) polygon([pts[0], pts[i], pts[i + 1]]); return; }
      if (kind === 'quad_strip') {
        for (let i = 0; i + 3 < pts.length; i += 2) polygon([pts[i], pts[i + 1], pts[i + 3], pts[i + 2]]);
        return;
      }
      const close = mode === 'close';
      const rings = contours.filter((c) => c.length > 1);
      if (!rings.length) return;
      if (rings.length === 1) return polygon(rings[0], close);
      // contours are holes: fill with evenodd, all rings closed
      emit(rings.map((r) => pathOf(r, true)).join(''), { kind: 'holes' });
    },
  });

  // ---------------------------------------------------- unused DOM / pixel bits
  // inputs report the value they were created with, as if nobody touched them
  const domStub = (initial) => {
    const el = { value: () => initial ?? '', checked: () => false, changed: () => el, input: () => el, mousePressed: () => el, parent: () => el, position: () => el, style: () => el, html: () => el, class: () => el, size: () => el };
    return el;
  };
  Object.assign(p, {
    createDiv: domStub, createInput: domStub, createButton: domStub, createCheckbox: domStub, createSlider: domStub, createP: domStub, select: domStub,
  });

  return {
    p,
    p5,
    marks,
    /** p5 resets the transform at the start of every draw(). */
    resetFrame() { matrix = [1, 0, 0, 1, 0, 0]; },
    get background() { return background; },
    get looping() { return looping; },
  };
}
