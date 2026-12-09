// Particles follow a static flow field and each one's motion depends only on its
// own state, so the SVG port runs one particle at a time through all its steps:
// its segments then sit next to each other and merge into polylines.
const PARTICLES = 600; // original 8000
const STEPS = 240; // frames of the original
const K = 4; // a vertex every K steps (8 px; the vortices are ~20 px across)
const CHUNK = 8; // start a new <path> every CHUNK vertices (about one turn), so a circling particle stacks alpha like the original
const ALPHA = 40; // original 5, raised for the fewer particles

export default {
  frames: 1,
  // a texture: keep the area, so the particles keep their density
  adapt: 'area',
  patches: [
    // the flow grid covers the canvas it got
    ['p.createCanvas(width, height);', 'p.createCanvas(width, height);\n    width = p.width; height = p.height;\n    flow_width = (width + offset * 2) / flow_cell_size;\n    flow_height = (height + offset * 2) / flow_cell_size;'],
    // fewer particles so the trails fit the SVG budget
    ['let number_of_particles = 8000;', `let number_of_particles = ${PARTICLES};`],
    // compute flow cells lazily (same values; the full grid took 1.5 s)
    ['row.push(calculate_flow(j * noise_size, i * noise_size, noise_radius));', 'row.push(null);'],
    ['    return flow_grid[p.floor(ypos / flow_cell_size)][p.floor(xpos / flow_cell_size)];\n  }\n\n  function display_particles', `    const i = p.floor(ypos / flow_cell_size), j = p.floor(xpos / flow_cell_size);
    return (flow_grid[i][j] ??= calculate_flow(j * noise_size, i * noise_size, noise_radius));
  }

  function display_particles`],
    // let draw() update one particle at a time
    [
      'function update_particles() {\n    for (var i = 0; i < number_of_particles; i++) {',
      'function update_particles(i0 = 0, i1 = number_of_particles) {\n    for (var i = i0; i < i1; i++) {',
    ],
    // one draw: each particle's whole trail as polylines, broken where it wraps
    [
      `  p.draw = function() {
    p.translate(-offset, -offset);
    //display_flow();
    update_particles();
    display_particles();
    tick += 0.002;
  };`,
      `  p.draw = function() {
    p.translate(-offset, -offset);
    p.strokeWeight(2);
    p.stroke(255, 240, 220, ${ALPHA});
    for (let i = 0; i < number_of_particles; i++) {
      let prt = particles[i], lx = prt.pos.x, ly = prt.pos.y;
      for (let s = 1; s <= ${STEPS}; s++) {
        update_particles(i, i + 1);
        if (p5.Vector.dist(prt.prev, prt.pos) >= 20) { lx = prt.pos.x; ly = prt.pos.y; continue; }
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
