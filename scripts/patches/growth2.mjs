export default {
  adapt: 'area',
  // the trees stop growing (every node exhausted) after ~1,000-1,500 frames on the seeds tried; later frames draw nothing
  frames: 3000,
  patches: [
    // only draw a tree's newest segment in frames where it grew: the original redraws the same opaque
    // segment of every finished tree each frame, which looks the same but multiplies the SVG paths
    [
      '      terminated = grow_all();\n      trees.forEach(display);',
      '      const done = trees.map(grow);\n      terminated = done.every((x) => x);\n      trees.forEach((tree, i) => { if (!done[i]) display(tree, i); });',
    ],
    // speed only (same result): squared distance instead of Math.hypot + p.max in the O(n) per-candidate check
    [
      '    return p5.Vector.dist(v.pos, u.pos) < p.max(v.boundary, u.boundary);',
      '    const b = Math.max(v.boundary, u.boundary);\n    return (v.pos.x - u.pos.x) ** 2 + (v.pos.y - u.pos.y) ** 2 < b * b;',
    ],
    // adapt: the cluster is sized from the short side (k = 1 at the original 950 x 950)
    ['  let terminated = false;', '  let terminated = false;\n  let k = 1;'],
    ['    p.createCanvas(950, 950);', '    p.createCanvas(950, 950);\n    k = Math.min(p.width, p.height) / 950;\n    radius = 400 * k;\n    initial_boundary_size = 15 * k;'],
    ['p.random(-250, 250)', 'p.random(-250 * k, 250 * k)', 'all'],
    ['p.strokeWeight(0.5 + v.boundary / 4);', 'p.strokeWeight(0.5 * k + v.boundary / 4);'],
    ['current.boundary <= 3 };', 'current.boundary <= 3 * k };'],
  ],
};
