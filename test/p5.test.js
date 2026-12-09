import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createContext } from '../src/p5.js';
import { toSVG } from '../src/svg.js';
import { createNoise } from '../src/noise.js';
import { rng } from '../src/random.js';

const svgOf = (draw, { w = 100, h = 100, seed = 's' } = {}) => {
  const ctx = createContext(seed);
  ctx.p.createCanvas(w, h);
  draw(ctx.p, ctx.p5);
  return toSVG(ctx, { width: w, height: h, background: ctx.background?.hex() ?? null, prefix: 'k' });
};
const paths = (svg) => [...svg.matchAll(/<path class="(k\d+)" d="([^"]*)"/g)].map((m) => ({ cls: m[1], d: m[2] }));
const css = (svg) => Object.fromEntries([...svg.matchAll(/\.(k\d+)\{([^}]*)\}/g)].map((m) => [m[1], m[2]]));

test('random, randomGaussian, noise and shuffle are seeded', () => {
  const run = (seed) => {
    const { p } = createContext(seed);
    return [p.random(), p.random(5, 10), p.randomGaussian(0, 1), p.noise(1.5, 2.5), p.shuffle([1, 2, 3, 4, 5]).join()];
  };
  assert.deepEqual(run('a'), run('a'));
  assert.notDeepEqual(run('a'), run('b'));
});

test('random() takes p5 forms: none, max, min/max, array', () => {
  const { p } = createContext('x');
  for (let i = 0; i < 200; i++) {
    const a = p.random(), b = p.random(10), c = p.random(-5, 5), d = p.random(['x', 'y']);
    assert.ok(a >= 0 && a < 1 && b >= 0 && b < 10 && c >= -5 && c < 5 && ['x', 'y'].includes(d));
  }
});

test('randomSeed restarts the stream', () => {
  const { p } = createContext('x');
  p.randomSeed(7);
  const a = [p.random(), p.random()];
  p.randomSeed(7);
  assert.deepEqual([p.random(), p.random()], a);
});

test('noise looks like p5 noise: in [0, 1), mean near 0.47, smooth', () => {
  const noise = createNoise(rng('n'));
  let sum = 0, min = 1, max = 0;
  const n = 20000;
  for (let i = 0; i < n; i++) {
    const v = noise(i * 0.37, i * 0.11, i * 0.05);
    sum += v; min = Math.min(min, v); max = Math.max(max, v);
  }
  assert.ok(min >= 0 && max < 1, `${min}..${max}`);
  assert.ok(Math.abs(sum / n - 0.47) < 0.03, `mean ${sum / n}`);
  assert.ok(Math.abs(noise(3.2, 1.1) - noise(3.2001, 1.1)) < 0.001, 'continuous');
});

test('colours: hex, gray, RGB, HSB, alpha, lerp', () => {
  const { p } = createContext('c');
  assert.equal(p.color('#fa4').hex(), '#fa4');
  assert.equal(p.color('#1c8b94').hex(), '#1c8b94');
  assert.equal(p.color(255).hex(), '#fff');
  assert.equal(p.color(0, 150).a, 150 / 255);
  assert.equal(p.color(255, 0, 0).hex(), '#f00');
  p.colorMode(p.HSB);
  assert.equal(p.color(120, 100, 100).hex(), '#0f0');
  assert.equal(p.color(0, 0, 0, 0.5).a, 0.5);
  p.colorMode(p.RGB);
  assert.equal(p.lerpColor(p.color(0), p.color(255), 0.5).hex(), '#808080');
});

test('transforms are baked into coordinates; push/pop restore them', () => {
  const svg = svgOf((p) => {
    p.push();
    p.translate(10, 20);
    p.line(0, 0, 5, 0);
    p.pop();
    p.line(0, 0, 0, 5);
  });
  const d = paths(svg).map((x) => x.d).join('');
  assert.match(d, /M10 20h5/);
  assert.match(d, /M0 0v5/);
});

test('scale multiplies stroke weight like p5', () => {
  const svg = svgOf((p) => {
    p.strokeWeight(2);
    p.scale(3);
    p.line(0, 0, 1, 1);
  });
  assert.match(Object.values(css(svg))[0], /stroke-width:6/);
});

test('rotated ellipses stay true ellipses', () => {
  const svg = svgOf((p) => {
    p.noStroke();
    p.translate(50, 50);
    p.rotate(Math.PI / 2);
    p.ellipse(0, 0, 40, 20);
  });
  assert.match(paths(svg)[0].d, /A20 10 90 /);
});

test('opaque same-paint strokes merge into one path; translucent ones only when connected', () => {
  const opaque = svgOf((p) => {
    p.line(0, 0, 10, 0);
    p.line(0, 5, 10, 5);
  });
  assert.equal(paths(opaque).length, 1);
  const crossing = svgOf((p) => {
    p.stroke(0, 100);
    p.line(0, 0, 10, 10);
    p.line(0, 10, 10, 0);
  });
  assert.equal(paths(crossing).length, 2, 'separate translucent strokes keep their alpha stacking');
  const trail = svgOf((p) => {
    p.stroke(0, 100);
    p.line(0, 0, 10, 10);
    p.line(10, 10, 20, 0);
  });
  assert.equal(paths(trail).length, 1);
});

test('fill + stroke shapes are not merged (paint order matters)', () => {
  const svg = svgOf((p) => {
    p.rect(0, 0, 10, 10);
    p.rect(5, 5, 10, 10);
  });
  assert.equal(paths(svg).length, 2);
});

test('background() and clear() drop what was drawn before', () => {
  const svg = svgOf((p) => {
    p.line(0, 0, 10, 10);
    p.background('#123456');
    p.line(0, 0, 5, 5);
  });
  assert.equal(paths(svg).length, 1);
  assert.match(svg, /fill="#123456"/);
  assert.equal(paths(svgOf((p) => { p.line(0, 0, 9, 9); p.clear(); })).length, 0);
});

test('blend modes become mix-blend-mode', () => {
  const svg = svgOf((p) => {
    p.blendMode(p.MULTIPLY);
    p.rect(0, 0, 10, 10);
  });
  assert.match(svg, /mix-blend-mode:multiply/);
});

test('beginShape contours use evenodd holes', () => {
  const svg = svgOf((p) => {
    p.noStroke();
    p.beginShape();
    [[0, 0], [10, 0], [10, 10], [0, 10]].forEach(([x, y]) => p.vertex(x, y));
    p.beginContour();
    [[3, 3], [3, 6], [6, 6], [6, 3]].forEach(([x, y]) => p.vertex(x, y));
    p.endContour();
    p.endShape(p.CLOSE);
  });
  assert.match(svg, /fill-rule:evenodd/);
  assert.equal((paths(svg)[0].d.match(/M/g) || []).length, 2);
});

test('p5.Vector basics', () => {
  const { p, p5 } = createContext('v');
  const v = p.createVector(3, 4);
  assert.equal(v.mag(), 5);
  assert.equal(p5.Vector.dist(p.createVector(0, 0), v), 5);
  const r = p.createVector(1, 0).rotate(Math.PI / 2);
  assert.ok(Math.abs(r.x) < 1e-12 && Math.abs(r.y - 1) < 1e-12);
  assert.equal(p5.Vector.fromAngle(0, 2).x, 2);
});

test('blend modes isolate the SVG so inlined art does not mix with the page', () => {
  assert.match(svgOf((p) => { p.blendMode(p.OVERLAY); p.rect(0, 0, 5, 5); }), /<g style="isolation:isolate">.*<\/g><\/svg>$/);
  assert.doesNotMatch(svgOf((p) => p.rect(0, 0, 5, 5)), /isolation/);
});

test('marks wholly off the canvas are dropped, like canvas clipping', () => {
  const svg = svgOf((p) => {
    p.noStroke();
    p.rect(200, 200, 10, 10);
    p.ellipse(-50, 50, 20);
    p.rect(95, 95, 10, 10); // partly inside: kept
  });
  assert.equal(paths(svg).length, 1);
});
