export default {
  adapt: 'area',
  // the tree stops growing (every node exhausted) after ~4,600 frames, one segment per frame; later frames draw nothing
  frames: 8000,
  patches: [
    // speed only (same result): squared distance instead of Math.hypot in the O(n) per-candidate check
    ['    return p5.Vector.dist(v,u) < boundary_size;', '    return (v.x - u.x) ** 2 + (v.y - u.y) ** 2 < boundary_size * boundary_size;'],
    // speed only: for..in over an array walks string keys; for..of is the same loop, faster
    ['    for (let t in tree) {\n      if (too_close_to_vertex(v,tree[t].pos)) return true;', '    for (const t of tree) {\n      if (too_close_to_vertex(v,t.pos)) return true;'],
    // adapt: the disc and the tree are sized from the short side (k = 1 at the original 850 x 850)
    ['  let terminated = false;', '  let terminated = false;\n  let k = 1;'],
    ['    p.createCanvas(850,850);', '    p.createCanvas(850,850);\n    k = Math.min(p.width, p.height) / 850;\n    boundary_size = 6 * k;'],
    ['p.ellipse(p.width/2, p.height/2, 500, 500);', 'p.ellipse(p.width/2, p.height/2, 500 * k, 500 * k);'],
    ['    p.strokeWeight(1);', '    p.strokeWeight(k);'],
    ['p.height / 2) > 300;', 'p.height / 2) > 300 * k;'],
  ],
};
