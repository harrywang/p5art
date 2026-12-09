// Each particle's motion depends only on its own state, so the SVG port runs one
// particle at a time through all its steps and joins the dots it would have drawn
// (at its altitude-shifted spot, while its noise value is in the band) into one polyline per run.
const PARTICLES = 400; // per set; original 4000
const ALPHA = 32; // original 10
const WEIGHT = 1.5; // original 0.7: fewer, wider, darker lines stand in for the dense dots
const STEPS = 480; // frames of the original
const K = 5; // a vertex every K steps

export default {
  frames: 1,
  // A tangle drawn in pixels around the centre. The canvas keeps its area; the
  // drawing runs on a virtual canvas VW × VH that holds the whole original one
  // (scaled down by S ≤ 1 to fit, S = 1 at the original size), and the noise field
  // is pinned to the original canvas's frame around the centre, so a wider or
  // taller frame shows more around the same drawing instead of stretching it.
  adapt: 'area',
  patches: [
    ['this.pos.x, 0, p.width', 'this.pos.x, (p.width - 1400) / 2, (p.width + 1400) / 2', 'all'],
    ['this.pos.y, 0, p.height', 'this.pos.y, (p.height - 900) / 2, (p.height + 900) / 2', 'all'],
    // the hill starts 3/5 down the original canvas: 90 px below the centre
    ['p.randomGaussian(3 * p.height / 5, 160)', 'p.randomGaussian(p.height / 2 + 90, 160)'],
    // fewer particles so the trails fit the SVG budget
    ['let number_of_particles = 4000;', `let number_of_particles = ${PARTICLES};`],
    // darker, wider strokes for the fewer particles
    ['p.stroke(20, 10);\n    p.strokeWeight(0.7);', `p.stroke(20, ${ALPHA});\n    p.strokeWeight(${WEIGHT});`],
    // one draw: each particle's whole trail, a polyline through every K-th dot of each run
    [
      `  p.draw = function() {
    particle_sets.forEach(function(particles, index) {
      particles.forEach(function(particle) {
        particle.update(index);
        particle.display(index);
      });
    });
  };`,
      `  p.draw = function() {
    particle_sets.forEach(function(particles, index) {
      particles.forEach(function(particle) {
        let run = [], n = 0, last;
        const flush = () => {
          if (last !== run[run.length - 1]) run.push(last);
          for (let i = 1; i < run.length; i++) p.line(run[i - 1][0], run[i - 1][1], run[i][0], run[i][1]);
          run = []; n = 0;
        };
        for (let f = 0; f < ${STEPS}; f++) {
          particle.update(index);
          if (particle.val > 0.482 && particle.val < 0.518) {
            const x = particle.pos.x, y = particle.pos.y + 10 - particle.altitude * 40 * p.map(particle.pos.y, 0, p.height + 100, 1, 4);
            last = [x, y];
            if (n % ${K} === 0) run.push(last);
            n++;
          } else if (n) flush();
        }
        flush();
      });
    });
    p.noLoop();
  };`,
    ],
    // the drawn spot's altitude shift is pinned to the same frame
    ['particle.pos.y, 0, p.height', 'particle.pos.y, (p.height - 900) / 2, (p.height + 900) / 2'],
    // the virtual canvas (these run last, over every patch above)
    ['p.width', 'VW', 'all'],
    ['p.height', 'VH', 'all'],
    ['let particle_sets = [];', 'let particle_sets = [];\n  let S = 1, VW, VH;'],
    ['p.createCanvas(1400, 900);', 'p.createCanvas(1400, 900);\n    S = Math.min(1, p.width / 1400, p.height / 900); VW = p.width / S; VH = p.height / S;'],
    ['  p.draw = function() {\n', '  p.draw = function() {\n    if (S !== 1) p.scale(S);\n'],
  ],
};
