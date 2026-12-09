/**
 * Seeded 3D value noise with octaves, shaped like p5's noise(): lattice
 * values are uniform random numbers, blended with a cosine curve, and
 * octaves are summed with amplitude 0.5, 0.25, ... (noiseDetail(4, 0.5) by
 * default). Output lies in [0, 1) and averages about 0.47, like p5's.
 * Written from scratch; it does not copy p5's (LGPL) implementation.
 */
export function createNoise(random) {
  const SIZE = 4096;
  let values;
  let perm;
  let octaves = 4;
  let falloff = 0.5;

  function seed(rand) {
    values = new Float64Array(SIZE);
    perm = new Uint16Array(SIZE * 2);
    for (let i = 0; i < SIZE; i++) values[i] = rand();
    const p = Array.from({ length: SIZE }, (_, i) => i);
    for (let i = SIZE - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < SIZE * 2; i++) perm[i] = p[i % SIZE];
  }
  seed(random);

  const M = SIZE - 1;
  const lattice = (x, y, z) => values[perm[(perm[(perm[x & M] + y) & M] + z) & M]];
  const ease = (t) => 0.5 * (1 - Math.cos(t * Math.PI));

  function octave(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = ease(x - xi), yf = ease(y - yi), zf = ease(z - zi);
    const lerp = (a, b, t) => a + (b - a) * t;
    const x00 = lerp(lattice(xi, yi, zi), lattice(xi + 1, yi, zi), xf);
    const x10 = lerp(lattice(xi, yi + 1, zi), lattice(xi + 1, yi + 1, zi), xf);
    const x01 = lerp(lattice(xi, yi, zi + 1), lattice(xi + 1, yi, zi + 1), xf);
    const x11 = lerp(lattice(xi, yi + 1, zi + 1), lattice(xi + 1, yi + 1, zi + 1), xf);
    return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
  }

  function noise(x, y = 0, z = 0) {
    // p5 mirrors negative coordinates, so noise(-x) === noise(x); some sketches rely on it for symmetry
    x = Math.abs(x); y = Math.abs(y); z = Math.abs(z);
    let sum = 0, amp = 0.5, f = 1;
    for (let o = 0; o < octaves; o++) {
      sum += amp * octave(x * f, y * f, z * f);
      amp *= falloff;
      f *= 2;
    }
    return sum;
  }

  noise.detail = (lod, fall) => {
    if (lod > 0) octaves = lod;
    if (fall > 0) falloff = fall;
  };
  noise.seed = seed;
  return noise;
}
