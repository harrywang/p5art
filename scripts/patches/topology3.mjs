// Particles follow a static flow field and each one's motion depends only on its
// own state, so the SVG port runs one particle at a time through all its steps:
// its segments then sit next to each other and merge into one polyline.
const PARTICLES = 1200; // original 3000
const STEPS = 320; // frames of the original
const K = 10; // a vertex every K steps (22 px; the field bends over ~300 px)
const ALPHA = 12; // original 5, raised for the fewer particles

export default {
  frames: 1,
  // a texture: keep the area, so the particles keep their density
  adapt: 'area',
  patches: [
    // the flow grid covers the canvas it got
    ['p.createCanvas(width, height);', 'p.createCanvas(width, height);\n    width = p.width; height = p.height;\n    flow_width = (width + offset * 2) / flow_cell_size;\n    flow_height = (height + offset * 2) / flow_cell_size;'],
    // the dark disc fits the shorter side, centred
    ['p.ellipse(p.width / 2, p.height / 2, width - 200);', 'p.ellipse(p.width / 2, p.height / 2, Math.min(width, height) - 200);'],
    // fewer particles so the trails fit the SVG budget
    ['let number_of_particles = 3000;', `let number_of_particles = ${PARTICLES};`],
    // let draw() update one particle at a time
    [
      'function update_particles() {\n    for (var i = 0; i < number_of_particles; i++) {',
      'function update_particles(i0 = 0, i1 = number_of_particles) {\n    for (var i = i0; i < i1; i++) {',
    ],
    // one draw: each particle's whole trail as a polyline, broken where it wraps;
    // segments outside the dark disc are white on white, so they are skipped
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
    p.stroke(255, ${ALPHA});
    const c = p.width / 2 + offset, cy = p.height / 2 + offset, R2 = (Math.min(p.width, p.height) / 2 - 95) ** 2;
    for (let i = 0; i < number_of_particles; i++) {
      let prt = particles[i], lx = prt.pos.x, ly = prt.pos.y;
      for (let s = 1; s <= ${STEPS}; s++) {
        update_particles(i, i + 1);
        if (p5.Vector.dist(prt.prev, prt.pos) >= 10) { lx = prt.pos.x; ly = prt.pos.y; continue; }
        if (s % ${K} === 0) {
          if ((lx - c) ** 2 + (ly - cy) ** 2 < R2 || (prt.pos.x - c) ** 2 + (prt.pos.y - cy) ** 2 < R2)
            p.line(lx, ly, prt.pos.x, prt.pos.y);
          lx = prt.pos.x; ly = prt.pos.y;
        }
      }
    }
    p.noLoop();
  };`,
    ],
  ],
};
