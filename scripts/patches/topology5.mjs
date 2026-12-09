// Particles follow a static flow field and each one's motion depends only on its
// own state, so the SVG port runs one particle at a time through all its steps:
// its segments then sit next to each other and merge into one polyline.
const PARTICLES = 800; // original 3000
const SKIP = 50; // the original draws nothing until tick > 0.1
const STEPS = 360; // frames of the original
const K = 9; // a vertex every K steps (13 px)
const CHUNK = 8; // start a new <path> every CHUNK vertices, so a particle circling its loop stacks alpha like the original
const ALPHA = 64; // original 13, raised for the fewer particles

export default {
  frames: 1,
  // a texture: keep the area, so the particles keep their density
  adapt: 'area',
  patches: [
    // the flow grid covers the canvas it got
    ['p.createCanvas(width, height);', 'p.createCanvas(width, height);\n    width = p.width; height = p.height;\n    flow_width = (width + offset * 2) / flow_cell_size;\n    flow_height = (height + offset * 2) / flow_cell_size;'],
    // fewer particles so the trails fit the SVG budget
    ['let number_of_particles = 3000;', `let number_of_particles = ${PARTICLES};`],
    // stroke alpha raised for the fewer particles
    ['p.random(255), 13);\n    col2 = p.color(p.random(255), p.random(255), p.random(255), 13);', `p.random(255), ${ALPHA});\n    col2 = p.color(p.random(255), p.random(255), p.random(255), ${ALPHA});`],
    // colour in 24 steps, so particles share a handful of CSS classes
    ['col2: p.lerpColor(col1, col2, p.noise(124 + r / 200, 355 + q / 200)),', 'col2: p.lerpColor(col1, col2, Math.round(p.noise(124 + r / 200, 355 + q / 200) * 24) / 24),'],
    // compute flow cells lazily (same values; the full grid took 3 s)
    ['row.push(calculate_flow(j * noise_size, i * noise_size, noise_radius));', 'row.push(null);'],
    ['    return flow_grid[p.floor(ypos / flow_cell_size)][p.floor(xpos / flow_cell_size)];\n  }\n\n  function display_particles', `    const i = p.floor(ypos / flow_cell_size), j = p.floor(xpos / flow_cell_size);
    return (flow_grid[i][j] ??= calculate_flow(j * noise_size, i * noise_size, noise_radius));
  }

  function display_particles`],
    // 100 samples round each cell instead of 200 (direction to within 3.6°), halving the noise calls
    ['for (var i = 0; i < 200; i++) {\n      let angle = i / 200 * p.TAU;', 'for (var i = 0; i < 100; i++) {\n      let angle = i / 100 * p.TAU;'],
    // let draw() update one particle at a time
    [
      'function update_particles() {\n    for (var i = 0; i < number_of_particles; i++) {',
      'function update_particles(i0 = 0, i1 = number_of_particles) {\n    for (var i = i0; i < i1; i++) {',
    ],
    // one draw: each particle's whole trail as a polyline, broken where it wraps
    [
      `  p.draw = function() {
    p.translate(-offset, -offset);
    //display_flow();
    update_particles();
    if (tick > 0.1) display_particles();
    tick += 0.002;
  };`,
      `  p.draw = function() {
    p.translate(-offset, -offset);
    for (let i = 0; i < number_of_particles; i++) {
      let prt = particles[i];
      p.stroke(prt.col2);
      for (let s = 0; s < ${SKIP}; s++) update_particles(i, i + 1);
      let lx = prt.pos.x, ly = prt.pos.y;
      for (let s = 1; s <= ${STEPS}; s++) {
        update_particles(i, i + 1);
        if (p5.Vector.dist(prt.prev, prt.pos) >= 10) { lx = prt.pos.x; ly = prt.pos.y; continue; }
        if (s % ${K} === 0) {
          // a 0.02 px nudge keeps the next segment from joining this path
          if (s % (${K} * ${CHUNK}) === 0) lx += 0.02;
          p.line(lx, ly, prt.pos.x, prt.pos.y); lx = prt.pos.x; ly = prt.pos.y;
        }
      }
    }
    p.noLoop();
  };`,
    ],
  ],
};
